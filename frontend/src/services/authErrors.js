export function authErrorMessage(error, action) {
  const status = error.response?.status;
  const detail = error.response?.data?.detail;
  let message;

  if (!error.response) {
    message = "Cannot reach the authentication server. Check that the FastAPI backend is running and the frontend API URL is correct.";
  } else if (status === 422) {
    const fields = Array.isArray(detail) ? detail.map(item => item.loc?.at(-1)) : [];
    if (fields.includes("email")) message = "Enter a valid email address.";
    else if (fields.includes("password")) message = "Check the password requirements.";
    else if (fields.includes("name")) message = "Enter a name between 2 and 100 characters.";
    else message = "Please check the details you entered.";
  } else if (status === 409) {
    message = "An account with this email already exists. Please sign in.";
  } else if (status === 401) {
    message = "Incorrect email or password.";
  } else if (status === 404) {
    message = "Authentication endpoint not found. Check the frontend API URL.";
  } else if (status === 503) {
    message = typeof detail === "string" ? detail : "Backend service unavailable. Check PostgreSQL and the backend terminal.";
  } else if (status >= 500) {
    message = "The backend encountered an error. Check the backend terminal for the cause.";
  } else {
    message = `${action} failed. Please check your details and try again.`;
  }

  return error.accountCreated
    ? `Your account was created, but automatic sign-in failed. Try signing in instead. ${message}`
    : message;
}
