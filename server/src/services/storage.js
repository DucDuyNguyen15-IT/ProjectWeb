// Where preview photos live (11-files.md). S3_BUCKET set: new photos go to that private bucket. Not set: UPLOAD_DIR.
// Names are always server-made (S5). The bucket is never public: photos leave only through GET /api/files/previews.
import fs from 'node:fs/promises';
import path from 'node:path';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { config } from '../config.js';

let client;
const s3 = () =>
  (client ??= new S3Client({
    region: config.s3.region,
    credentials: { accessKeyId: config.s3.accessKeyId, secretAccessKey: config.s3.secretAccessKey },
    maxAttempts: 2,
    requestHandler: { connectionTimeout: 3000, requestTimeout: 15000 },
  }));
const object = (name) => ({ Bucket: config.s3.bucket, Key: `previews/${name}` });
const onDisk = (name) => path.join(config.uploadDir, path.basename(name));

export async function savePhoto(name, buffer, mime) {
  if (config.s3) {
    await s3().send(new PutObjectCommand({ ...object(name), Body: buffer, ContentType: mime }));
    return;
  }
  await fs.mkdir(config.uploadDir, { recursive: true });
  await fs.writeFile(onDisk(name), buffer, { flag: 'wx' });
}

/** The photo's bytes, or null when it is nowhere. The disk comes first: the seed's drawings and older photos are there. */
export async function readPhoto(name) {
  const local = await fs.readFile(onDisk(name)).catch(() => null);
  if (local || !config.s3) return local;
  try {
    const { Body } = await s3().send(new GetObjectCommand(object(name)));
    return Buffer.from(await Body.transformToByteArray());
  } catch (e) {
    if (e.name === 'NoSuchKey') return null;
    throw e;
  }
}

/** Undo savePhoto after a failed upload. */
export async function removePhoto(name) {
  if (config.s3) await s3().send(new DeleteObjectCommand(object(name)));
  else await fs.rm(onDisk(name), { force: true });
}
