import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

// Thư mục duy nhất được phép phục vụ file tải xuống (khớp với outputDir dùng ở /api/download, /api/process).
const ALLOWED_DIR = path.resolve('/tmp');

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawPath = searchParams.get('path');

  if (!rawPath) {
    return NextResponse.json({ error: 'Thiếu tham số path' }, { status: 400 });
  }

  const resolved = path.resolve(rawPath);

  // Chặn path traversal: chỉ cho phép đọc file nằm trong ALLOWED_DIR.
  if (resolved !== ALLOWED_DIR && !resolved.startsWith(ALLOWED_DIR + path.sep)) {
    return NextResponse.json({ error: 'Đường dẫn không hợp lệ' }, { status: 400 });
  }

  try {
    const stat = await fs.stat(resolved);
    if (!stat.isFile()) {
      return NextResponse.json({ error: 'Không tìm thấy file' }, { status: 404 });
    }

    const data = await fs.readFile(resolved);
    const filename = path.basename(resolved);
    const ext = path.extname(resolved).toLowerCase();
    const contentType =
      ext === '.mp3' ? 'audio/mpeg' :
      ext === '.mp4' ? 'video/mp4' :
      ext === '.srt' ? 'application/x-subrip' :
      'application/octet-stream';

    return new NextResponse(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(data.length),
      },
    });
  } catch {
    return NextResponse.json({ error: 'Không tìm thấy file' }, { status: 404 });
  }
}
