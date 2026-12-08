import type { Meta, StoryObj } from '@storybook/react-vite'
import App from '@app/App'

const meta = {
  component: App,
} satisfies Meta<typeof App>

export default meta

export const Default: StoryObj<typeof meta> = {}
