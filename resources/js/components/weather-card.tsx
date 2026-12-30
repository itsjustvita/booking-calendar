import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Cloud } from 'lucide-react';

export interface WeatherData {
    temperature: number | null;
    description: string;
    humidity: number | null;
    windSpeed: number | null;
    location: string;
    forecast: { date: string; dayName: string; temperature: number | null; description: string }[];
}

export function WeatherCard({ weather, className }: { weather: WeatherData | null; className?: string }) {
    return (
        <Card className={`glass-card gap-4 ${className ?? ''}`}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Cloud className="size-4" />
                    Wetter{weather && ` in ${weather.location}`}
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {weather ? (
                    <>
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <p className="text-3xl font-semibold">{weather.temperature ?? '–'} °C</p>
                                <p className="text-white/80">{weather.description}</p>
                            </div>
                            <dl className="grid grid-cols-[auto_auto] gap-x-3 text-sm">
                                <dt className="text-white/70">Luftfeuchtigkeit</dt>
                                <dd className="text-right">{weather.humidity ?? '–'} %</dd>
                                <dt className="text-white/70">Wind</dt>
                                <dd className="text-right">{weather.windSpeed ?? '–'} km/h</dd>
                            </dl>
                        </div>

                        <ul className="grid grid-cols-3 gap-2 border-t border-white/20 pt-4 text-center" aria-label="Nächste drei Tage">
                            {weather.forecast.map((day) => (
                                <li key={day.date}>
                                    <p className="text-xs text-white/70">{day.dayName}</p>
                                    <p className="text-lg font-semibold">{day.temperature ?? '–'} °C</p>
                                    <p className="text-xs text-white/70">{day.description}</p>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <p className="text-sm text-white/80">Die Wetterdaten sind gerade nicht erreichbar.</p>
                )}
            </CardContent>
        </Card>
    );
}
