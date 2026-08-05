import { api } from '@/services/api'
import type {
  BookmarkGroup,
  CreateBookmarkGroupInput,
  ReorderBoardLayoutInput,
  UpdateBookmarkGroupInput,
} from '@/types'

export const bookmarkGroupApi = api.injectEndpoints({
  endpoints: (build) => ({
    getBookmarkGroups: build.query<BookmarkGroup[], void>({
      query: () => ({ url: '/bookmark-groups', method: 'GET' }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'BookmarkGroup' as const, id })),
              { type: 'BookmarkGroup', id: 'LIST' },
            ]
          : [{ type: 'BookmarkGroup', id: 'LIST' }],
    }),
    createBookmarkGroup: build.mutation<BookmarkGroup, CreateBookmarkGroupInput>({
      query: (body) => ({ url: '/bookmark-groups', method: 'POST', body }),
      invalidatesTags: [{ type: 'BookmarkGroup', id: 'LIST' }],
    }),
    updateBookmarkGroup: build.mutation<BookmarkGroup, UpdateBookmarkGroupInput>({
      query: ({ id, ...body }) => ({
        url: `/bookmark-groups/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'BookmarkGroup', id },
        { type: 'BookmarkGroup', id: 'LIST' },
      ],
    }),
    reorderBoardLayout: build.mutation<BookmarkGroup[], ReorderBoardLayoutInput>({
      query: (body) => ({
        url: '/bookmark-groups/reorder-layout',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'BookmarkGroup', id: 'LIST' }],
    }),
    deleteBookmarkGroup: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/bookmark-groups/${id}`, method: 'DELETE' }),
      invalidatesTags: [
        { type: 'BookmarkGroup', id: 'LIST' },
        { type: 'Bookmark', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetBookmarkGroupsQuery,
  useCreateBookmarkGroupMutation,
  useUpdateBookmarkGroupMutation,
  useReorderBoardLayoutMutation,
  useDeleteBookmarkGroupMutation,
} = bookmarkGroupApi
