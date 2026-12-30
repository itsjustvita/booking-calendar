import { TextField } from '@/components/form-fields';
import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { Head, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';

interface AdminSettingsProps {
    weatherLocation: { city: string; country: string; coordinates: { lat: number; lon: number } };
}

export default function AdminSettings({ weatherLocation }: AdminSettingsProps) {
    const { data, setData, patch, processing, errors } = useForm({
        city: weatherLocation.city,
        country: weatherLocation.country,
        lat: String(weatherLocation.coordinates.lat),
        lon: String(weatherLocation.coordinates.lon),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        patch(route('admin.weather-location.update'), { preserveScroll: true });
    };

    return (
        <AppLayout>
            <Head title="Wetterstandort" />

            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Wetterstandort" description="Für diesen Ort zeigt das Dashboard das Wetter." />

                    <div className="glass-card rounded-xl p-6">
                        <form onSubmit={submit} className="flex flex-col gap-5">
                            <div className="grid gap-5 sm:grid-cols-2">
                                <TextField
                                    id="city"
                                    label="Ort"
                                    value={data.city}
                                    onChange={(event) => setData('city', event.target.value)}
                                    required
                                    error={errors.city}
                                />
                                <TextField
                                    id="country"
                                    label="Land"
                                    value={data.country}
                                    onChange={(event) => setData('country', event.target.value)}
                                    required
                                    error={errors.country}
                                />
                                <TextField
                                    id="lat"
                                    label="Breitengrad"
                                    type="number"
                                    step="any"
                                    value={data.lat}
                                    onChange={(event) => setData('lat', event.target.value)}
                                    required
                                    error={errors.lat}
                                />
                                <TextField
                                    id="lon"
                                    label="Längengrad"
                                    type="number"
                                    step="any"
                                    value={data.lon}
                                    onChange={(event) => setData('lon', event.target.value)}
                                    required
                                    error={errors.lon}
                                />
                            </div>
                            <p className="text-sm text-white/80">
                                Die Koordinaten finden Sie zum Beispiel auf{' '}
                                <a
                                    href="https://www.latlong.net/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-white underline underline-offset-4"
                                >
                                    latlong.net
                                </a>
                                .
                            </p>
                            <Button type="submit" variant="light" disabled={processing} className="self-end">
                                {processing ? 'Wird gespeichert …' : 'Speichern'}
                            </Button>
                        </form>
                    </div>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
