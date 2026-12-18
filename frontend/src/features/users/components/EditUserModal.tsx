import { App } from 'antd';
import { useEffect } from 'react';
import { useUpdateUser, type User } from '../api';
import { EditPersonModal } from './EditPersonModal';

/** UC33 Admin sửa thông tin tài khoản; ca làm chỉ hiện với Staff. Vai trò, trạng thái đổi ở nút riêng. */
export const EditUserModal = ({ user, onClose }: { user: User | null; onClose: () => void }) => {
  const { message } = App.useApp();
  const update = useUpdateUser();

  useEffect(() => {
    if (user) update.reset();
    // Chỉ đặt lại khi mở
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  return (
    <EditPersonModal
      title={user ? `Sửa tài khoản: ${user.fullName}` : 'Sửa tài khoản'}
      person={user}
      withShift={user?.role === 'STAFF'}
      pending={update.isPending}
      error={update.error}
      onClose={onClose}
      onSubmit={(body) =>
        user &&
        update.mutate(
          { id: user.id, body },
          {
            onSuccess: () => {
              void message.success('Đã lưu tài khoản');
              onClose();
            },
          },
        )
      }
    />
  );
};
