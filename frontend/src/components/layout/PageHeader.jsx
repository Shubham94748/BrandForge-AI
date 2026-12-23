
export default function PageHeader({
  eyebrow,
  title,
  description,
  action
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-9">
      <div>
        {eyebrow && (
          <p className="text-[10px] uppercase tracking-[2.5px] text-[#8975B7] font-bold mb-3">
            {eyebrow}
          </p>
        )}

        <h1 className="font-serif text-3xl md:text-[38px] leading-tight text-[#292630]">
          {title}
        </h1>

        {description && (
          <p className="text-sm text-[#89838E] mt-2">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}
