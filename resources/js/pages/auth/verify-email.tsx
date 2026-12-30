import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('verification.send'));
    };

    return (
        <AuthLayout
            title="E-Mail-Adresse bestätigen"
            description="Öffnen Sie dazu den Link in der E-Mail, die Sie von uns bekommen haben."
            status={status === 'verification-link-sent' ? 'Die E-Mail ist noch einmal unterwegs.' : undefined}
        >
            <Head title="E-Mail-Adresse bestätigen" />

            <form onSubmit={submit} className="flex flex-col gap-5">
                <Button type="submit" variant="light" disabled={processing}>
                    {processing ? 'Wird geschickt …' : 'E-Mail noch einmal schicken'}
                </Button>
                <TextLink href={route('logout')} method="post" as="button" className="self-center text-sm">
                    Abmelden
                </TextLink>
            </form>
        </AuthLayout>
    );
}
