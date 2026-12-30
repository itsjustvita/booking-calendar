import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';
import { type ComponentProps } from 'react';

export default function AuthLayout(props: ComponentProps<typeof AuthLayoutTemplate>) {
    return <AuthLayoutTemplate {...props} />;
}
