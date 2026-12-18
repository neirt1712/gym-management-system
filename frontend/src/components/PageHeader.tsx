import { Grid, Space, Typography, theme } from 'antd';
import type { ReactNode } from 'react';
import { space } from '../theme/tokens';

type Props = {
  /** Danh từ, ví dụ "Hội viên". */
  title: ReactNode;
  /** Một dòng mô tả ngắn, không bắt buộc. */
  description?: ReactNode;
  /** Nút chính ở góc phải; mỗi màn tối đa một nút primary. */
  extra?: ReactNode;
};

/** Chiều cao thanh nút dính đáy trên điện thoại, chừa chỗ để nội dung cuối trang không bị che. */
const BAR_HEIGHT = 64;

/**
 * Đầu trang dùng chung (frontend-ui.md, mục Bố cục một trang).
 * Điện thoại (< 768px): nút chính dính đáy màn.
 */
export const PageHeader = ({ title, description, extra }: Props) => {
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  // Chỉ coi là điện thoại khi có breakpoint khớp; môi trường không đo được kích thước (jsdom) giữ bố cục thường.
  const mobile = screens.xs === true || (screens.sm === true && screens.md === false);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: space.md,
        marginBottom: space.lg,
      }}
    >
      <div>
        <Typography.Title level={2} style={{ margin: 0 }}>
          {title}
        </Typography.Title>
        {description && (
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: space.xs }}>
            {description}
          </Typography.Text>
        )}
      </div>
      {extra && !mobile && <Space wrap>{extra}</Space>}
      {extra && mobile && (
        <>
          <div aria-hidden style={{ height: BAR_HEIGHT, width: '100%', order: 99 }} />
          <div
            style={{
              position: 'fixed',
              insetInline: 0,
              bottom: 0,
              zIndex: 10,
              minHeight: BAR_HEIGHT,
              padding: space.sm + space.xs,
              display: 'flex',
              justifyContent: 'center',
              background: token.colorBgContainer,
              boxShadow: token.boxShadowSecondary,
            }}
          >
            <Space wrap>{extra}</Space>
          </div>
        </>
      )}
    </div>
  );
};
