// Public backend address only.
window.CONTEXT_CONFIG = Object.freeze({
  apiBase: ["127.0.0.1", "localhost"].includes(location.hostname) ? "" : "https://mmseztjqsynn6xk7a2vcvzu5py0bjcza.lambda-url.us-west-2.on.aws"
});
