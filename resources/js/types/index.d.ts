import { LucideIcon } from 'lucide-react';
import type { Config } from 'ziggy-js';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    ziggy: Config & { location: string };
    today: string;
    stayTimes: { arrivalFrom: string; departureUntil: string };
    sidebarOpen: boolean;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user';
    is_active: boolean;
    avatar?: string;
    category?: UserCategory | null;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export interface UserCategory {
    id: number;
    name: string;
    color: string;
    description?: string | null;
}

export interface Toast {
    type: 'success' | 'error';
    message: string;
}

/** All calendar days are strings in the form YYYY-MM-DD. */
export interface Booking {
    id: number;
    titel: string;
    beschreibung: string | null;
    start_datum: string;
    end_datum: string;
    nights: number;
    period: string;
    status: 'reserviert' | 'gebucht';
    status_name: string;
    created_at: string;
    user: {
        id: number;
        name: string;
        email: string;
        category: UserCategory | null;
    };
    can_edit: boolean;
    can_delete: boolean;
    can_confirm: boolean;
}

export interface BookedStay {
    start_datum: string;
    end_datum: string;
}

/** Names the booking that occupies the morning and the one that occupies the afternoon of a day. */
export interface CalendarDay {
    date: string;
    morning: number | null;
    afternoon: number | null;
}

export interface CalendarMonth {
    year: number;
    month: number;
    name: string;
    days: CalendarDay[];
}

export interface Todo {
    id: number;
    titel: string;
    beschreibung: string | null;
    status: 'offen' | 'erledigt';
    prioritaet: 1 | 2 | 3;
    faelligkeitsdatum: string | null;
    is_overdue: boolean;
    created_at: string;
    completed_at: string | null;
    creator: { id: number; name: string };
    completed_by: { id: number; name: string } | null;
    comments: TodoComment[];
}

export interface TodoComment {
    id: number;
    kommentar: string;
    created_at: string;
    edited_at: string | null;
    user: { id: number; name: string };
    replies?: TodoComment[];
}

export interface LogbookEntry {
    id: number;
    text: string | null;
    created_at: string;
    user: { id: number; name: string };
    photos: LogbookPhoto[];
    likes: { id: number; name: string }[];
    comments: LogbookComment[];
    can_delete: boolean;
}

/** With the size of the large version in pixels. */
export interface LogbookPhoto {
    id: number;
    width: number;
    height: number;
}

export interface LogbookComment {
    id: number;
    kommentar: string;
    created_at: string;
    user: { id: number; name: string };
    can_delete: boolean;
}
