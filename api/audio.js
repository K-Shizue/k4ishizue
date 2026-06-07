// Proxy endpoint: GET /audio/nama-lagu.mp3
// Mengambil file dari Supabase Storage dan stream ke client
// Sehingga URL jadi: https://suaranada.vercel.app/audio/nama-lagu.mp3

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  // Ambil nama file dari query (di-inject oleh vercel.json rewrite)
  const filename = req.query.filename;
  if (!filename) {
    return res.status(400).json({ error: 'Filename tidak ditemukan' });
  }

  const storageUrl = `${process.env.PUBLIC_AUDIO_BASE_URL}/${filename}`;

  try {
    const upstream = await fetch(storageUrl, {
      headers: { Range: req.headers.range || '' },
    });

    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'File tidak ditemukan' });
    }

    // Forward headers penting untuk audio streaming
    const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    const acceptRanges = upstream.headers.get('accept-ranges');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // cache 1 tahun
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);

    // Status 206 untuk partial content (range request dari audio player)
    res.status(req.headers.range ? 206 : 200);

    // Stream body langsung ke client
    const { Readable } = require('stream');
    const nodeStream = Readable.fromWeb
      ? Readable.fromWeb(upstream.body)
      : require('stream').Readable.from(upstream.body);

    nodeStream.pipe(res);
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil file: ' + err.message });
  }
};
