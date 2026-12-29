---
title: "Design an uploader for files of several gigabytes"
tags: [system-design, architecture]
difficulty: hard
---

# Question

Users upload videos of up to 10 GB from laptops on unreliable Wi-Fi. Design the upload so that a dropped connection or a closed tab doesn't mean starting over.

# Answer

One `POST` with the whole file fails here: any interruption loses everything, and proxies often cap request size and duration. Split the file into parts.

**Flow, using S3-style multipart upload:**

1. The client asks your API to start an upload, sending name, size and type. The API checks permissions and quota, starts the multipart upload, and returns an `uploadId`.
2. The client slices the file. `file.slice()` doesn't read the data into memory.
3. The client gets a **presigned URL** per part and sends each part straight to storage, so your servers never carry the bytes.
4. When all parts are up, the client calls "complete" with the part numbers and their ETags. The server assembles the file and checks it.

S3 requires parts of at least 5 MiB (except the last) and allows 10,000 parts, so choose the size from the file:

```js
const MiB = 1024 * 1024;
const partSize = Math.max(8 * MiB, Math.ceil(file.size / 10_000));

function* parts(file) {
  for (let start = 0, number = 1; start < file.size; start += partSize, number++) {
    yield { number, blob: file.slice(start, start + partSize) };
  }
}
```

**Concurrency and retries:** send about 3 to 6 parts at once. Retry each failed part with exponential backoff and jitter. Sending a part again with the same number overwrites it, so retries are safe. Presigned URLs expire, so ask for them in small batches and request a new one after a 403.

**Resuming after the tab closes:**

- Save `uploadId` and a fingerprint (name, size, last modified) in IndexedDB.
- The browser can't silently reopen the file after a reload. Ask the user to choose it again, compare the fingerprint, then ask the server which parts it already has. The server's list is the one to trust.
- Chromium can store a file handle in IndexedDB and ask for permission again, which is a nice extra.

**Progress:** `fetch` has no upload progress event, so use `XMLHttpRequest` and `xhr.upload.onprogress` and add up the bytes of all parts. Smooth the speed estimate, or the time remaining will jump around.

**Heavy work off the main thread:** if you compute checksums, do it in a Web Worker. Storage can verify a checksum per part, which finds corruption early.

**Security:**

- Check the type from the file's content on the server. The name and MIME type come from the client.
- Scan and transcode before making the file available, so that "uploaded" and "ready" are separate states in the UI.
- Serve user files from a different origin than your app.
- Add a storage lifecycle rule that deletes unfinished uploads, because you pay for orphaned parts.

**UI details:** pause, resume and cancel per file, a warning on leaving the page while an upload runs, and error messages that say what to do next.

**Alternatives:** the tus protocol offers resumable uploads with ready-made clients and servers. The IETF is standardizing a similar protocol for HTTP, still a draft at the end of 2026.
