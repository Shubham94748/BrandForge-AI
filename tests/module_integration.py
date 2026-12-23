"""Run from the workspace with Vite on localhost:5173. PostgreSQL changes roll back."""
import base64, os, pathlib, secrets, sys, tempfile
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

backend = pathlib.Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(backend))
os.chdir(backend)
with tempfile.TemporaryDirectory() as td:
    temp = pathlib.Path(td)
    os.environ.update(SECRET_KEY=secrets.token_hex(32), MEDIA_ROOT=td,
                      CLOUDFLARE_ACCOUNT_ID="", CLOUDFLARE_API_TOKEN="", MAGIC_HOUR_API_KEY="")
    from app.main import engine
    from app import database, main, migrate
    from services import generation_service
    # All sessions share an outer test transaction with an isolated search path.
    with engine.connect() as conn:
        schema = "test_" + secrets.token_hex(8)
        conn.execute(text("CREATE SCHEMA " + schema))
        conn.execute(text("SET LOCAL search_path TO " + schema))
        assert conn.scalar(text("select current_schema()")) == schema
        factory = sessionmaker(bind=conn, join_transaction_mode="rollback_only")
        database.SessionLocal = generation_service.SessionLocal = factory
        main.engine = conn
        from contextlib import nullcontext
        from types import SimpleNamespace
        migrate.engine = SimpleNamespace(dialect=conn.dialect, begin=lambda: nullcontext(conn))
        from app.main import app, engine
        from app.migrate import upgrade
        from app.config import settings
        from app.services import providers
        from sqlalchemy import text
        def ok(condition,label):
            assert condition,label
            print('PASS',label,flush=True)
        # Actual database startup, schema, auth, owner isolation.
        with TestClient(app) as client:
            def call(method,url,status,**kw):
                r=client.request(method,url,**kw)
                ok(r.status_code==status, f'{method} {url}: expected {status}, got {r.status_code}')
                return r
            call('GET','/health',200)
            print('OpenAPI paths:',len(call('GET','/openapi.json',200).json()['paths']))
            ok(conn.execute(text('SELECT 1')).scalar()==1,'PostgreSQL connection')
            def auth(email):
                call('POST','/api/auth/register',201,json={'name':'Module Test','email':email,'password':'testpass789'})
                t=call('POST','/api/auth/login',200,json={'email':email,'password':'testpass789'}).json()['access_token']
                return {'Authorization':'Bearer '+t}
            a=auth('module1@example.com');b=auth('module2@example.com')
            call('GET','/api/settings',401)
            call('GET','/api/auth/me',200,headers=a)
            payload={'name':'Test Brand','industry':'Fashion','audience':'Adults','style':'Modern','colors':['#112233','#ffffff','#000000'],'tone':'Friendly','description':'Brand description','personality':'Warm','category':'Clothing','positioning':'Premium'}
            brand=call('POST','/api/brands/',201,headers=a,json=payload).json();bid=brand['id']
            url=f'/api/brands/{bid}'
            ok(call('GET',url,200,headers=a).json()['personality']=='Warm','Identity persists')
            call('GET',url,404,headers=b)
            call('PUT',url,200,headers=a,json={'typography':'Serif','guidelines':'Use brand colors'})
            upgrade(); upgrade()
            ok(call('GET',url,200,headers=a).json()['description']=='Brand description','Repeated migration preserves existing data')
            png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX2sAAAAASUVORK5CYII=')
            asset=call('POST',url+'/assets',201,headers=a,data={'kind':'logo'},files={'image':('logo.png',png,'image/png')}).json()
            call('GET',asset['url'],401); call('GET',asset['url'],404,headers=b)
            ok(call('GET',asset['url'],200,headers=a).content==png,'Uploaded media bytes match')
            call('GET',url+'/assets',404,headers=b)
            call('GET','/api/settings',200,headers=a)
            call('PUT','/api/settings',200,headers=a,json={'name':'New Name','email':'module1@example.com','notify_generation':False,'notify_product':True})
            ok(call('GET','/api/settings',200,headers=a).json()['notify_product'],'Preferences persist')
            call('PUT','/api/settings/password',401,headers=a,json={'current_password':'wrong','new_password':'newpass789'})
            call('PUT','/api/settings/password',204,headers=a,json={'current_password':'testpass789','new_password':'newpass789'})
            call('POST','/api/auth/login',401,json={'email':'module1@example.com','password':'testpass789'})
            call('POST','/api/auth/login',200,json={'email':'module1@example.com','password':'newpass789'})
            from app.schemas.generation import ImageRequest
            for size in ("512","768","1024"):
                for ratio in ("1:1","4:3","3:4","4:5","16:9","9:16"):
                    ImageRequest(brand_id=bid,prompt="test",resolution=size,aspect_ratio=ratio)
                    assert all(256 <= x <= 1920 and x%16==0 for x in providers.dimensions(ratio,size))
            ok(True,"All advertised image dimensions")
            g={'brand_id':bid,'prompt':'Logo design'}
            call('POST','/api/generations/image',503,headers=a,json=g)
            call('POST','/api/generations/video',503,headers=a,json=g)
            settings.CLOUDFLARE_ACCOUNT_ID='a' * 32;settings.CLOUDFLARE_API_TOKEN='test-token';settings.MAGIC_HOUR_API_KEY='test-video-token'
            def fake_cf(url,**kwargs):
                ok('/flux-2-klein-9b' in url and kwargs['files']['width'][1]=='1024','Cloudflare multipart contract (mock)')
                return httpx.Response(200,json={'success':True,'result':{'image':base64.b64encode(png).decode()}})
            with patch.object(providers.httpx,'post',side_effect=fake_cf):
                created=call('POST','/api/generations/image',201,headers=a,json=g).json()
                gid=created['id']; same=call('GET',f'/api/generations/{gid}',200,headers=a).json()
                ok(same['status']=='COMPLETED','Mock Cloudflare output persisted')
                call('GET',same['output_urls'][0],404,headers=b)
                ok(call('GET',same['output_urls'][0],200,headers=a).content==png,'Private generation output bytes')
                call('POST','/api/generations/image-to-image',201,headers=a,data=g,files={'image':('logo.png',png,'image/png')})
            def fake_mh(url,**kwargs):
                ok(url.endswith('/text-to-video') and kwargs['json']['style']['prompt'].startswith('Logo design'),'Magic Hour text-video request contract (mock)')
                return httpx.Response(200,json={'id':'testjob','credits_charged':5})
            with patch.object(providers.httpx,'post',side_effect=fake_mh):
                v=call('POST','/api/generations/video',201,headers=a,json=g).json();vid=v['id']
            mp4=b'0000ftyp0000'
            with patch.object(providers,'magic_status',return_value={'status':'complete','downloads':[{'url':'https://example.magichour.ai/test.mp4'}]}),patch.object(providers,'download_video',return_value=mp4):
                ok(call('GET',f'/api/generations/{vid}/status',200,headers=a).json()['status']=='COMPLETED','Mock Magic Hour completion persisted')
            def mock_mh_upload(method,path,**kwargs):
                ok(path=="/files/upload-urls" and kwargs["json"]["items"][0]["extension"]=="png","Magic Hour upload request (mock)")
                return {"items":[{"upload_url":"https://test.magichour.ai/upload","file_path":"test/input.png"}]}
            def fake_i2v(url,**kwargs):
                ok(url.endswith("/image-to-video") and kwargs["json"]["assets"]["image_file_path"]=="test/input.png" and "aspect_ratio" not in kwargs["json"],"Magic Hour image-to-video contract (mock)")
                return httpx.Response(200,json={"id":"testjob2","credits_charged":6})
            with patch.object(providers,"mh_request",side_effect=mock_mh_upload),patch.object(providers.httpx,"put",return_value=httpx.Response(200)),patch.object(providers.httpx,"post",side_effect=fake_i2v):
                call("POST","/api/generations/image-to-video",201,headers=a,data=g,files={"image":("source.png",png,"image/png")})
            detail=call('GET',f'/api/generations/{vid}',200,headers=a).json()
            ok(detail['credits_charged']==5,'Provider credit record')
            ok(call('GET',detail['output_urls'][0],200,headers=a).content==mp4,'Protected video bytes (mock fixture)')
            ok(call('GET','/api/dashboard',200,headers=a).json()['images']==2,'Actual dashboard image count')
            ok(call('GET','/api/dashboard',200,headers=b).json()['images']==0,'Dashboard isolation')
            call('GET','/api/generations/',401)
            call('GET','/api/auth/me',401,headers={'Authorization':'Bearer invalid'})
            call('GET',f'/api/generations/{gid}',404,headers=b)
            call('POST','/api/generations/image',404,headers=b,json=g)
            call('POST','/api/generations/image',422,headers=a,json=dict(g,prompt=' '))
            call('POST','/api/generations/video',422,headers=a,json=dict(g,duration=99))
            call('POST','/api/generations/image-to-video',415,headers=a,data=g,files={'image':('bad.png',b'bad','image/png')})
            with patch.object(providers.httpx,'post',side_effect=httpx.ReadTimeout('timeout')) as post:
                unknown=call('POST','/api/generations/image',201,headers=a,json=g).json()
                path='/api/generations/'+str(unknown['id'])
                ok(call('GET',path+'/status',200,headers=a).json()['status']=='UNKNOWN','Ambiguous submission isolated')
                call('POST',path+'/retry',409,headers=a)
                ok(post.call_count==1,'No duplicate submissions')
            disposable=call('POST','/api/brands/',201,headers=a,json=payload).json()
            disposable_url='/api/brands/'+str(disposable['id'])
            call('DELETE',disposable_url,404,headers=b)
            call('DELETE',disposable_url,200,headers=a)
            call('GET',disposable_url,404,headers=a)
            call('DELETE',url+'/assets/'+str(asset['id']),204,headers=a)
            call('GET',asset['url'],404,headers=a)
            from playwright.sync_api import sync_playwright, expect
            from urllib.parse import urlsplit
            with patch.object(providers,"magic_status",return_value={"status":"rendering"}), sync_playwright() as pw:
                browser=pw.chromium.launch(channel="chrome",headless=True)
                page=browser.new_page()
                errors=[]
                page.on("pageerror",lambda e:errors.append(e.name))
                page.on("console",lambda e:errors.append(e.type) if e.type=="error" else None)
                def api(route):
                    req=route.request
                    u=urlsplit(req.url)
                    headers={k:v for k,v in req.headers.items() if k in ("authorization","origin","content-type")}
                    response=client.request(req.method,u.path+("?" + u.query if u.query else ""),headers=headers,content=req.post_data_buffer)
                    route.fulfill(status=response.status_code,headers=dict(response.headers),body=response.content)
                page.route("http://127.0.0.1:8000/**",api)
                base="http://localhost:5173"
                page.goto(base+"/settings")
                page.wait_for_url(base+"/login")
                ok(True,"Protected route redirects")
                page.goto(base+"/register")
                page.locator("input").nth(0).fill("New Tester")
                page.locator("input").nth(1).fill("test-new@example.com")
                page.locator("input").nth(2).fill("newpass789")
                page.locator("button[type=submit]").click(timeout=5000)
                page.wait_for_url(base+"/",timeout=6000)
                ok(True,"Browser registration")
                page.evaluate("sessionStorage.clear()")
                page.goto(base+"/login")
                page.get_by_placeholder("you@example.com").fill("module1@example.com")
                page.get_by_placeholder("Enter your password").fill("newpass789")
                page.get_by_role("button",name="Sign in").click();page.wait_for_url(base+"/")
                ok(True,"Browser real login")
                for route,heading in [("/brands","My Brands"),("/create","Create Brand"),("/ai-studio","AI Studio"),("/brand-kit","Brand Kit"),("/settings","Settings")]:
                    page.goto(base+route);expect(page.get_by_role("heading",name=heading,exact=True).first).to_be_visible(timeout=10000)
                    ok(True,"Browser loads "+route)
                page.goto(base+"/ai-studio");expect(page.get_by_text("Logo design",exact=True).first).to_be_visible(timeout=10000);ok(True,"Browser generation history persisted")
                page.goto(base+"/brand-kit");expect(page.get_by_role("button",name="Save brand kit").first).to_be_visible(timeout=10000)
                page.goto(base+"/settings");expect(page.get_by_role("button",name="Save settings")).to_be_visible(timeout=10000)
                page.goto(base+"/studio")
                expect(page.get_by_text("FLUX 2 Klein 9B",exact=True).first).to_be_visible()
                page.goto(base+"/ai-studio")
                page.get_by_role("button",name="video",exact=True).click()
                expect(page.get_by_role("button",name="Generate video")).to_be_visible()
                page.set_default_timeout(8000)
                page.goto(base+"/create")
                page.get_by_placeholder("e.g. UrbanWear").fill("Wizard Brand")
                page.locator("select").first.select_option(index=1)
                page.locator('input[type=file]').set_input_files(dict(name="logo.png",mimeType="image/png",buffer=png))
                def advance(): page.get_by_role("button",name="Continue",exact=True).click()
                advance()
                page.locator("textarea").first.fill("Designers")
                advance()
                page.get_by_text("Minimal Luxury",exact=True).first.click()
                page.get_by_placeholder("e.g. Warm and confident").fill("Calm")
                advance()
                advance()
                page.get_by_role("button",name="Create brand",exact=True).last.click()
                page.wait_for_url(base+"/brands")
                page.get_by_placeholder("Search your brands...").fill("Wizard")
                expect(page.get_by_text("Wizard Brand",exact=True).first).to_be_visible()
                page.locator("select").last.select_option(label="Minimal Luxury")
                expect(page.get_by_text("Wizard Brand",exact=True).first).to_be_visible()
                page.goto(base+"/brand-kit")
                expect(page.get_by_label("Brand personality").first).to_have_value("Calm")
                ok(True,"Browser brand wizard, search, filter and personality")
                page.goto(base+"/ai-studio")
                expect(page.get_by_label("Brand Kit logo")).to_be_visible()
                page.get_by_label("Brand Kit logo").select_option(index=1)
                page.get_by_label("Prompt",exact=True).fill("Logo motion")
                with patch.object(providers.httpx,"post",side_effect=lambda url,**kw:httpx.Response(200,json={"result":{"image":base64.b64encode(png).decode()}})) as provider:
                    page.get_by_role("button",name="Generate image",exact=True).click()
                    expect(page.get_by_role("button",name="Download",exact=True)).to_be_visible(timeout=12000)
                    ok("input_image_0" in provider.call_args.kwargs["files"],"Brand logo sent in multipart request")
                page.reload()
                with page.expect_download() as download:
                    page.get_by_role("button",name="Download",exact=True).click()
                ok(download.value.path().read_bytes()==png,"Image refresh and download")
                page.goto(base+"/studio")
                page.locator("textarea").first.fill("Legacy studio")
                with patch.object(providers.httpx,"post",side_effect=fake_cf):
                    page.get_by_role("button",name="Generate with AI").click()
                    expect(page.get_by_text("Legacy studio",exact=True).last).to_be_visible()
                    expect(page.locator('img[alt="Generated image 1"]')).to_be_visible(timeout=12000)
                ok(True,"Legacy Studio generate and preview")
                page.goto(base+"/ai-studio")
                page.get_by_role("button",name="video",exact=True).click()
                page.get_by_label("Prompt",exact=True).fill("Logo design")
                record_clip="""async () => {
                    const c=document.createElement('canvas');
                    c.width=c.height=64;
                    const ctx=c.getContext('2d');
                    const recorder=new MediaRecorder(c.captureStream(10),{mimeType:'video/mp4;codecs=vp9'});
                    const chunks=[];
                    recorder.ondataavailable=e=>chunks.push(e.data);
                    const done=new Promise(resolve=>recorder.onstop=resolve);
                    recorder.start(200);
                    for(let i=0;i<15;i++){
                        ctx.fillStyle=i%2?'white':'purple';
                        ctx.fillRect(0,0,64,64);
                        await new Promise(r=>setTimeout(r,100));
                    }
                    recorder.stop();
                    await done;
                    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
                }"""
                for attempt in range(3):
                    fixture=bytes(page.evaluate(record_clip))
                    if fixture: break
                assert fixture[4:8] == b"ftyp"
                def status(job):
                    return {"status":"complete","downloads":[{"url":"https://example.magichour.ai/demo.mp4"}]} if job=="testjob" else {"status":"rendering"}
                from contextlib import contextmanager
                @contextmanager
                def stream(*args,**kwargs):
                    yield httpx.Response(200,content=fixture)
                with patch.object(providers.httpx,"post",side_effect=fake_mh),patch.object(providers,"magic_status",side_effect=status),patch.object(providers.httpx,"stream",side_effect=stream):
                    page.get_by_role("button",name="Generate video",exact=True).click()
                    expect(page.locator("video")).to_be_visible(timeout=14000)
                page.reload()
                page.wait_for_function("document.querySelector('video')?.videoWidth === 64")
                with page.expect_download() as download:
                    page.get_by_role("button",name="Download",exact=True).click()
                ok(download.value.path().read_bytes()==fixture,"Browser MP4 fixture playback metadata, refresh and download")
                print("Browser errors", errors)
                ok(not errors,"No uncaught browser JavaScript errors")
                browser.close()
