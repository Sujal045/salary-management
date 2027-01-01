import { createApp } from './app.ts'

const port = process.env.PORT ?? 3000

createApp().listen(port, (error) => {
  if (error) throw error
  console.log(`Listening on port ${port}`)
})
