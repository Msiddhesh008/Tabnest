import { api } from '@/services/api'
import type {
  CalendarEvent,
  CreateCalendarEventInput,
  UpdateCalendarEventInput,
} from '@/types'

export const calendarApi = api.injectEndpoints({
  endpoints: (build) => ({
    getCalendarEvents: build.query<CalendarEvent[], void>({
      query: () => ({ url: '/calendar-events', method: 'GET' }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'CalendarEvent' as const, id })),
              { type: 'CalendarEvent', id: 'LIST' },
            ]
          : [{ type: 'CalendarEvent', id: 'LIST' }],
    }),
    createCalendarEvent: build.mutation<CalendarEvent, CreateCalendarEventInput>({
      query: (body) => ({ url: '/calendar-events', method: 'POST', body }),
      invalidatesTags: [{ type: 'CalendarEvent', id: 'LIST' }],
    }),
    updateCalendarEvent: build.mutation<CalendarEvent, UpdateCalendarEventInput>({
      query: ({ id, ...body }) => ({
        url: `/calendar-events/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'CalendarEvent', id },
        { type: 'CalendarEvent', id: 'LIST' },
      ],
    }),
    deleteCalendarEvent: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/calendar-events/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'CalendarEvent', id },
        { type: 'CalendarEvent', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetCalendarEventsQuery,
  useCreateCalendarEventMutation,
  useUpdateCalendarEventMutation,
  useDeleteCalendarEventMutation,
} = calendarApi
