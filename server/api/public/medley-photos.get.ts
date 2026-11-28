/**
 * Liste les photos du dossier R2 `events/meetups-medley/` pour la preuve sociale en homepage.
 * Côté serveur uniquement (credentials R2 jamais exposés au client).
 */

import { ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3'
import { defineCachedEventHandler } from 'nitropack/runtime'
import { useRuntimeConfig } from 'nitropack/runtime'

export interface MedleyPhotoItem {
  thumbUrl: string
  fullUrl: string
  alt: string
}

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif|gif)$/i

function formatAltFromKey(key: string): string {
  const filename = key.split('/').pop() || 'Vue Montreal'
  const base = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return base ? `Vue Montreal — ${base}` : 'Vue Montreal'
}

function encodeObjectKey(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

export default defineCachedEventHandler(async (): Promise<MedleyPhotoItem[]> => {
  const config = useRuntimeConfig()
  const accessKeyId = String(config.r2AccessKeyId || '').trim()
  const secretAccessKey = String(config.r2SecretAccessKey || '').trim()
  const bucket = String(config.r2BucketName || '').trim()
  const publicUrl = String(config.r2PublicUrl || '').trim().replace(/\/+$/, '')
  const accountId = String(config.r2AccountId || '').trim()
  const endpoint = String(config.r2Endpoint || '').trim()
    || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '')
  const prefix = String(config.r2MeetupsMedleyPrefix || 'events/meetups-medley/').trim()

  if (!accessKeyId || !secretAccessKey || !bucket || !publicUrl || !endpoint) {
    console.warn('[r2] Configuration R2 incomplète pour medley-photos')
    return []
  }

  try {
    const client = new S3Client({
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    })

    const response = await client.send(new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      MaxKeys: 50,
    }))

    const contents = response.Contents ?? []
    return contents
      .filter((obj) => {
        const key = obj.Key
        return Boolean(key && !key.endsWith('/') && IMAGE_EXT_RE.test(key))
      })
      .sort((a, b) => {
        const ta = a.LastModified ? a.LastModified.getTime() : 0
        const tb = b.LastModified ? b.LastModified.getTime() : 0
        return tb - ta
      })
      .map((obj) => {
        const key = obj.Key!
        const url = `${publicUrl}/${encodeObjectKey(key)}`
        return {
          thumbUrl: url,
          fullUrl: url,
          alt: formatAltFromKey(key),
        }
      })
  } catch (e) {
    console.error('[r2] Erreur lors du listing des photos medley:', e instanceof Error ? e.message : String(e))
    return []
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: () => 'public:medley-photos',
})
