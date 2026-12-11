import type { Meta, StoryObj } from '@storybook/react-vite'
import { useArgs } from 'storybook/preview-api'
import { fn } from 'storybook/test'
import { BikkuriFilterButton } from './bikkuri-filter-button'
import { markKinds as variants } from '@shared/entity/mark/mark'

const meta = {
  title: 'UI/BikkuriFilterButton',
  // 説明ページは bikkuri-filter-button.mdx に書くので、自動の説明ページは作らない
  tags: ['!autodocs'],
  component: BikkuriFilterButton,
  args: { variant: 'abunai', pressed: true, count: 2, onClick: fn() },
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
  // 押されているかは使う側が持つので、ここでは args に持たせる
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>()
    return (
      <BikkuriFilterButton
        {...args}
        onClick={(event) => {
          args.onClick?.(event)
          updateArgs({ pressed: !args.pressed })
        }}
      />
    )
  },
} satisfies Meta<typeof BikkuriFilterButton>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const NotPressed: Story = { args: { pressed: false } }
