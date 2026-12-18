import { Alert, Modal, Typography } from 'antd';
import { useEffect, useId, useRef, useState } from 'react';
import { space } from '../../../theme/tokens';

type Props = { open: boolean; onClose: () => void; onScan: (text: string) => void };

/**
 * UC16 Quét mã QR của hội viên bằng camera (máy quầy, điện thoại). Thư viện `html5-qrcode` chỉ tải khi mở hộp.
 * Trình duyệt chỉ cho dùng camera trên `localhost` hoặc HTTPS.
 */
export const CameraScanModal = ({ open, onClose, onScan }: Props) => {
  const regionId = `qr-${useId().replace(/:/g, '')}`;
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    if (!open) return;
    done.current = false;
    setError(null);
    let stop: (() => Promise<void>) | null = null;
    let cancelled = false;

    void import('html5-qrcode')
      .then(async ({ Html5Qrcode }) => {
        if (cancelled) return;
        const scanner = new Html5Qrcode(regionId, false);
        stop = async () => {
          if (scanner.isScanning) await scanner.stop();
          scanner.clear();
        };
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => {
            // Một lần quét chỉ check-in một lần
            if (done.current) return;
            done.current = true;
            onScan(text);
          },
          () => undefined,
        );
      })
      .catch(() => {
        if (!cancelled)
          setError('Không mở được camera. Cho phép trình duyệt dùng camera, hoặc nhập mã bằng máy quét.');
      });

    return () => {
      cancelled = true;
      void stop?.().catch(() => undefined);
    };
    // Chỉ khởi động lại khi mở hộp
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Modal open={open} title="Quét mã QR bằng camera" footer={null} onCancel={onClose} destroyOnClose>
      <Typography.Paragraph type="secondary">
        Đưa mã QR trên điện thoại hội viên vào khung.
      </Typography.Paragraph>
      {error && <Alert type="warning" showIcon message={error} style={{ marginBottom: space.md }} />}
      <div id={regionId} style={{ width: '100%', minHeight: 240 }} />
    </Modal>
  );
};
