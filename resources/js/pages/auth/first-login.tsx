import { NewPasswordForm } from '@/components/new-password-form';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, Link } from '@inertiajs/react';

interface FirstLoginProps {
    token: string;
    /** Missing if the link is not valid any more. */
    user: { name: string; email: string } | null;
}

export default function FirstLogin({ token, user }: FirstLoginProps) {
    if (!user) {
        return (
            <AuthLayout title="Dieser Link gilt nicht mehr" description="Er ist abgelaufen oder wurde schon benutzt.">
                <Head title="Zugangslink ungültig" />

                <div className="flex flex-col gap-5 text-sm text-white/90">
                    <p>
                        Haben Sie schon ein Passwort festgelegt? Dann melden Sie sich damit an. Sonst fragen Sie den Administrator nach einem neuen
                        Link.
                    </p>
                    <Button variant="light" asChild>
                        <Link href={route('login')}>Zur Anmeldung</Link>
                    </Button>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title={`Willkommen, ${user.name}`}
            description="Legen Sie Ihr Passwort fest. Künftig melden Sie sich damit und mit Ihrer E-Mail-Adresse an."
        >
            <Head title="Erste Anmeldung" />
            <NewPasswordForm action={route('first-login.store')} token={token} email={user.email} submitLabel="Passwort festlegen" />
        </AuthLayout>
    );
}
