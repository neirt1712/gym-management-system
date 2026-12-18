import { PageHeader } from '../../components';
import { ClassRoster } from '../../features/classes/components/ClassRoster';

/** UC38 Quầy xem lớp sắp diễn ra và ai đã đăng ký (`/staff/classes`), chỉ đọc. */
export const StaffClassesPage = () => (
  <div>
    <PageHeader title="Lớp học" description="Xem lớp sắp diễn ra và danh sách hội viên đã đăng ký." />
    <ClassRoster emptyText="Chưa có lớp nào sắp diễn ra" />
  </div>
);
