import { api } from '@/services/api'
import type { CreatePageInput, Page, UpdatePageInput } from '@/types'

export const pageApi = api.injectEndpoints({
  endpoints: (build) => ({
    getPages: build.query<Page[], void>({
      query: () => ({ url: '/pages', method: 'GET' }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Page' as const, id })),
              { type: 'Page', id: 'LIST' },
            ]
          : [{ type: 'Page', id: 'LIST' }],
    }),
    createPage: build.mutation<Page, CreatePageInput>({
      query: (body) => ({ url: '/pages', method: 'POST', body }),
      invalidatesTags: [{ type: 'Page', id: 'LIST' }],
    }),
    updatePage: build.mutation<Page, UpdatePageInput>({
      query: ({ id, ...body }) => ({
        url: `/pages/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Page', id },
        { type: 'Page', id: 'LIST' },
      ],
    }),
    deletePage: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/pages/${id}`, method: 'DELETE' }),
      invalidatesTags: [
        { type: 'Page', id: 'LIST' },
        { type: 'BookmarkGroup', id: 'LIST' },
        { type: 'Bookmark', id: 'LIST' },
        { type: 'Settings', id: 'CURRENT' },
      ],
    }),
  }),
})

export const {
  useGetPagesQuery,
  useCreatePageMutation,
  useUpdatePageMutation,
  useDeletePageMutation,
} = pageApi
