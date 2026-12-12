import type { Meta, StoryObj } from '@storybook/react-vite'
import { within } from 'storybook/test'
import { Flow } from './flow'
import { mockMarksApi } from './mock-marks-api'
import { Screen } from './screen'

const meta = {
  title: '画面の流れ/閲覧する',
  tags: ['!autodocs'],
  component: Screen,
  args: { path: '/' },
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  beforeEach: mockMarksApi(),
} satisfies Meta<typeof Screen>

export default meta

type Story = StoryObj<typeof meta>

export const All: Story = {
  name: '全体',
  render: () => (
    <Flow
      screens={[
        { storyId: '画面の流れ-閲覧する--list', label: '一覧' },
        { storyId: '画面の流れ-閲覧する--opened', label: 'びっくりを開く' },
        { storyId: '画面の流れ-閲覧する--filtered', label: '種類で絞り込む' },
        { storyId: '画面の流れ-閲覧する--unavailable', label: '読み込めない' },
      ]}
    />
  ),
}

export const List: Story = { name: '一覧' }

export const Opened: Story = { name: 'びっくりを開く', args: { path: '/?mark=pen' } }

export const Filtered: Story = {
  name: '種類で絞り込む',
  play: async ({ canvasElement }) => {
    // userEvent だとキーボードの操作とみなされてフォーカスリングが出るので、要素の click() で押す
    (await within(canvasElement).findByRole('button', { name: '危ない' })).click()
  },
}

export const Unavailable: Story = { name: '読み込めない', args: { path: '/errors/unavailable' } }
