import { NewPasswordForm } from '@/components/new-password-form';
import AuthLayout from '@/layouts/auth-layout';
import { Head } from '@inertiajs/react';

export default function ResetPassword({ token, email }: { token: string; email: string }) {
    return (
        <AuthLayout title="Neues Passwort festlegen" description="Danach melden Sie sich mit dem neuen Passwort an.">
            <Head title="Neues Passwort festlegen" />
            <NewPasswordForm action={route('password.store')} token={token} email={email} submitLabel="Passwort ändern" />
        </AuthLayout>
    );
}
