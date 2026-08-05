import { api } from '@/services/api'
import type {
  Bookmark,
  CreateBookmarkInput,
  ReorderBookmarksInput,
  UpdateBookmarkInput,
} from '@/types'

export const bookmarkApi = api.injectEndpoints({
  endpoints: (build) => ({
    getBookmarks: build.query<Bookmark[], void>({
      query: () => ({ url: '/bookmarks', method: 'GET' }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Bookmark' as const, id })),
              { type: 'Bookmark', id: 'LIST' },
            ]
          : [{ type: 'Bookmark', id: 'LIST' }],
    }),
    createBookmark: build.mutation<Bookmark, CreateBookmarkInput>({
      query: (body) => ({ url: '/bookmarks', method: 'POST', body }),
      invalidatesTags: [{ type: 'Bookmark', id: 'LIST' }],
    }),
    updateBookmark: build.mutation<Bookmark, UpdateBookmarkInput>({
      query: ({ id, ...body }) => ({
        url: `/bookmarks/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Bookmark', id },
        { type: 'Bookmark', id: 'LIST' },
      ],
    }),
    reorderBookmarks: build.mutation<Bookmark[], ReorderBookmarksInput>({
      query: (body) => ({ url: '/bookmarks/reorder', method: 'POST', body }),
      invalidatesTags: [{ type: 'Bookmark', id: 'LIST' }],
    }),
    deleteBookmark: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/bookmarks/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Bookmark', id },
        { type: 'Bookmark', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetBookmarksQuery,
  useCreateBookmarkMutation,
  useUpdateBookmarkMutation,
  useReorderBookmarksMutation,
  useDeleteBookmarkMutation,
} = bookmarkApi
