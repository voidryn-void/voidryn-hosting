// VOIDRYN HOSTING Worker
export default {
  async fetch(request) {
    return new Response("VOIDRYN HOSTING API is running!", {
      headers: { "content-type": "text/plain" }
    });
  }
};
