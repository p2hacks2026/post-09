import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { BikkuriButton } from './bikkuri-button'
import { markKinds as variants } from '@shared/entity/mark/mark'

const meta = {
  title: 'UI/BikkuriButton',
  // 説明ページは bikkuri-button.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: BikkuriButton,
  args: { variant: 'abunai', onClick: fn() },
  argTypes: {
    variant: { control: 'select', options: variants },
  },
  decorators: [
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BikkuriButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Abunai: Story = { args: { variant: 'abunai' } }

export const Kaiketsu: Story = { args: { variant: 'kaiketsu' } }

export const Disabled: Story = { args: { disabled: true } }

/** 種類を並べる。3 つ目の種類は決まっていない */
export const All: Story = {
  render: (args) => (
    <div className="flex gap-4">
      {variants.map((variant) => (
        <BikkuriButton key={variant} {...args} variant={variant} />
      ))}
    </div>
  ),
}
