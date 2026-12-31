import { NewPasswordForm } from '@/components/new-password-form';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, Link } from '@inertiajs/react';

interface ResetPasswordProps {
    token: string;
    /** Missing if the link is not valid any more. */
    email: string | null;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    if (!email) {
        return (
            <AuthLayout title="Dieser Link gilt nicht mehr" description="Er ist abgelaufen oder wurde schon benutzt.">
                <Head title="Link ungültig" />

                <div className="flex flex-col gap-5">
                    <Button variant="light" asChild>
                        <Link href={route('password.request')}>Neuen Link anfordern</Link>
                    </Button>
                    <TextLink href={route('login')} className="self-center text-sm">
                        Zurück zur Anmeldung
                    </TextLink>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Neues Passwort festlegen" description="Danach melden Sie sich mit dem neuen Passwort an.">
            <Head title="Neues Passwort festlegen" />
            <NewPasswordForm action={route('password.store')} token={token} email={email} submitLabel="Passwort ändern" />
        </AuthLayout>
    );
}
