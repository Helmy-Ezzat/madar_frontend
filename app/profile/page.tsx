import type { Metadata } from 'next';
import MyProfile from './_components/MyProfile';

export const metadata: Metadata = {
    title: 'ملفي الشخصي',
    robots: { index: false, follow: false },
};

export default function ProfilePage() {
    return <MyProfile />;
}
