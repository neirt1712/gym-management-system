import { App } from 'antd';
import { useEffect } from 'react';
import { useUpdateMember, type MemberDetail } from '../../members/api';
import { EditPersonModal } from '../../users/components/EditPersonModal';

/** UC20 Quầy sửa thông tin hội viên. */
export const EditMemberModal = ({
  member,
  onClose,
}: {
  member: MemberDetail | null;
  onClose: () => void;
}) => {
  const { message } = App.useApp();
  const update = useUpdateMember();

  useEffect(() => {
    if (member) update.reset();
    // Chỉ đặt lại khi mở
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member?.id]);

  return (
    <EditPersonModal
      title={member ? `Sửa hồ sơ: ${member.fullName}` : 'Sửa hồ sơ'}
      person={member}
      pending={update.isPending}
      error={update.error}
      onClose={onClose}
      onSubmit={(body) =>
        member &&
        update.mutate(
          { id: member.id, body },
          {
            onSuccess: () => {
              void message.success('Đã lưu hồ sơ');
              onClose();
            },
          },
        )
      }
    />
  );
};
