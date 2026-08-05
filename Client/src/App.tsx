import { RouterProvider } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from '@/store'
import { router } from '@/routes'
import { AuthBootstrap } from '@/components/AuthBootstrap'

export default function App() {
  return (
    <Provider store={store}>
      <AuthBootstrap />
      <RouterProvider router={router} />
    </Provider>
  )
}
