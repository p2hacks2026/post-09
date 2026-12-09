import type { Meta, StoryObj } from '@storybook/react-vite'
import { RegistrationScreen } from './registration-screen'

const meta = {
  title: '画面/登録画面',
  component: RegistrationScreen,
  args: { id: 'demo' },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof RegistrationScreen>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
