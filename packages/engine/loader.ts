import { decode } from "./decode.mjs";
self.onmessage = async ({ data: url }) => {
  try {
    const res = await fetch(url);
    if (!res.ok || !res.body) throw Error(url);
    const value = await new Response(
      res.body.pipeThrough(new DecompressionStream("gzip")),
    ).json();
    self.postMessage({ url, value: await decode(value) });
  } catch (e) {
    self.postMessage({ url, error: url + String(e) });
  }
};
