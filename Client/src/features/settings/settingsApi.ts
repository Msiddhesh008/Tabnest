import { api } from '@/services/api'
import type { AppSettings, UpdateSettingsInput } from '@/types'

export const settingsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getSettings: build.query<AppSettings, void>({
      query: () => ({ url: '/settings', method: 'GET' }),
      providesTags: [{ type: 'Settings', id: 'CURRENT' }],
    }),
    updateSettings: build.mutation<AppSettings, UpdateSettingsInput>({
      query: (body) => ({ url: '/settings', method: 'PATCH', body }),
      invalidatesTags: [{ type: 'Settings', id: 'CURRENT' }],
    }),
  }),
})

export const { useGetSettingsQuery, useUpdateSettingsMutation } = settingsApi
