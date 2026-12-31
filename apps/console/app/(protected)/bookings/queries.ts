"use client";

import type {
    BookingCreate,
    BookingOptions,
    BookingPatch,
    BulkBookingPatch,
} from "@/types/booking";
import { useOrganizations } from "@/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

/** Prefix of every bookings list query, whatever its filters. */
export const BOOKINGS_QUERY_KEY = "bookings";

/** `warnings` is set when the change can be saved by confirming it. */
export class BookingSaveError extends Error {
    constructor(
        message: string,
        public warnings: string[] = [],
    ) {
        super(message);
    }
}

const sendJson = async (
    method: "POST" | "PATCH",
    url: string,
    body: unknown,
): Promise<Response> => {
    const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new BookingSaveError(
            typeof error?.error === "string"
                ? error.error
                : `Failed to save (${response.status})`,
            error?.warnings,
        );
    }

    return response;
};

/** Creates a booking, or updates one when given its id. */
export const useSaveBooking = (companyId: string, bookingId?: string) => {
    const queryClient = useQueryClient();

    return useMutation<void, BookingSaveError, BookingCreate | BookingPatch>({
        mutationFn: async (body) => {
            const url = `/api/company/${companyId}/booking`;
            if (bookingId) await sendJson("PATCH", `${url}/${bookingId}`, body);
            else await sendJson("POST", url, body);
        },
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: [BOOKINGS_QUERY_KEY] }),
    });
};

export const useBulkUpdateBookings = () => {
    const { org, companyQuery } = useOrganizations();
    const queryClient = useQueryClient();

    return useMutation<{ updated: number }, BookingSaveError, BulkBookingPatch>(
        {
            mutationFn: async (patch) => {
                const params = new URLSearchParams(
                    companyQuery.map((id) => ["companyIds", id]),
                );
                const response = await sendJson(
                    "PATCH",
                    `/api/organization/${org?.id}/booking?${params}`,
                    patch,
                );
                return response.json();
            },
            onSuccess: () =>
                queryClient.invalidateQueries({
                    queryKey: [BOOKINGS_QUERY_KEY],
                }),
        },
    );
};

export const useBookingOptions = (companyId: string) =>
    useQuery<BookingOptions>({
        queryKey: ["booking-options", companyId],
        // Blank until a company is chosen for a new booking.
        enabled: !!companyId,
        queryFn: async () => {
            const response = await fetch(
                `/api/company/${companyId}/booking-option`,
            );
            if (!response.ok)
                throw new Error(`Failed to load options (${response.status})`);
            return response.json();
        },
        // Services and symptoms barely change; don't refetch per booking.
        staleTime: 5 * 60 * 1000,
    });
