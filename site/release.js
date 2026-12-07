window.ObdRelease = (() => {
  "use strict";

  // Public signing key from the verified OBD AI release APK.
  const releaseKey = "MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEA1T9LfDhKWJesUAvnM3pVnDqhNZojS/fcvF+Yg4C+hAjPZlMRLeEshcKyDoBzoWXXGfitJfA/saJgDNlfHCxyLUrhvl55O4zH+LuBZRRZPTAm4x6f8CSkUF0dZdNvEs0mGFEYH8F4251lU4xHOgcTMwbYuZv2XRpfI11VZVTj6cETI7Sg5l+ogwoh0rFmko1o9Zo2k3KMqMk/rLhJV33eLimaaEf3v0NRHpJbw37EQWOnXx0ApT6LneU1bEVBR1osJObgmqxmkU92sXW80Fz7XdASoa0LYUwTxT0RBb7nJXlqHNyyt5f0egTiAAAtJDN+wouJ9lE3YtVDpm0buM1AUXmKx+SQUv1AP9Ybnkvhisi6t2FQH/q1t0cDkLb6hxPx7enDf7cX1Nah59HLGOCoCXlAO/l/PxOLEut+YhDdWhQLXT6oX+/UgS/8flgYDcm3Za+kFgjgg8BwKnnKnYBLW17NIiTjOAuy7tex5q8cLKP1+MdBv/qrVbvkCdbQP3WxVXJVUClQkN2Lcv5rGQNP4mT72EjQV4H3lWyPnJE/DoHVPVz0eG8OMEEY/TEdkpczWNAhzUTjBSAHXKJ2pI7aYjRW81knDLLXV8Xx2E83SxlLa4gHgsPTFMKh1fpsaecoaelV2rNDgsTLIXm8cEyGWWpjXlnVFt7U8LNZ2tkGCD0CAwEAAQ==";
  // These two releases predate signed metadata. Their hashes are pinned for the rollout.
  const legacy = {
    "42065647745": "dc477428ae6510f547f574c6746f91b21b873076c8945ee754683fece1e82b24",
    "42066266045": "dafd119ca1ac61bfd0199e5715bb829b76a0fd75e8625e20d34e794000902aa2"
  };
  const bytes = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

  async function resolve(run) {
    if (typeof run !== "string" || !/^\d{1,20}$/.test(run)) throw new Error("release id");
    const file = `dl/app-${run}.bin`;
    if (Object.hasOwn(legacy, run)) return { file, sha256: legacy[run] };
    const options = { cache: "no-store", redirect: "error" };
    const [metadata, detached] = await Promise.all([
      fetch(`dl/meta-${run}.json`, options), fetch(`dl/meta-${run}.sig`, options)
    ]);
    if (!metadata.ok || !detached.ok) throw new Error("release metadata");
    const data = await metadata.arrayBuffer();
    const sig = bytes((await detached.text()).trim());
    const key = await crypto.subtle.importKey("spki", bytes(releaseKey), algorithm, false, ["verify"]);
    if (!(await crypto.subtle.verify(algorithm, key, sig, data))) throw new Error("release signature");
    const { run: signedRun, sha256 } = JSON.parse(new TextDecoder().decode(data));
    if (signedRun !== run || typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) throw new Error("release metadata");
    return { file, sha256 };
  }

  return { resolve };
})();
