import Quickstart from '../../examples/index';
import Button from '../../examples/button';
import IconButton from '../../examples/icon-button';
import Toggle from '../../examples/toggle';
import ToggleGroup from '../../examples/toggle-group';
import ButtonGroup from '../../examples/button-group';
import Input from '../../examples/input';
import Label from '../../examples/label';
import Textarea from '../../examples/textarea';
import Field from '../../examples/field';
import InputGroup from '../../examples/input-group';
import InputOTP from '../../examples/input-otp';
import NumberInput from '../../examples/number-input';
import Checkbox from '../../examples/checkbox';
import RadioGroup from '../../examples/radio-group';
import Select from '../../examples/select';
import Switch from '../../examples/switch';
import Slider from '../../examples/slider';
import InlineEdit from '../../examples/inline-edit';
import FileDropzone from '../../examples/file-dropzone';
import Combobox from '../../examples/combobox';
import MultiSelect from '../../examples/multi-select';
import Calendar from '../../examples/calendar';
import DatePicker from '../../examples/date-picker';
import DateRangePicker from '../../examples/date-range-picker';
import ColorSwatchPicker from '../../examples/color-swatch-picker';
import IconPicker from '../../examples/icon-picker';
import Breadcrumb from '../../examples/breadcrumb';
import Pagination from '../../examples/pagination';
import Tabs from '../../examples/tabs';
import Link from '../../examples/link';
import Container from '../../examples/container';
import Card from '../../examples/card';
import ScrollArea from '../../examples/scroll-area';
import Separator from '../../examples/separator';
import Collapsible from '../../examples/collapsible';
import Accordion from '../../examples/accordion';
import AspectRatio from '../../examples/aspect-ratio';
import SplitPane from '../../examples/split-pane';
import Avatar from '../../examples/avatar';
import Badge from '../../examples/badge';
import Kbd from '../../examples/kbd';
import Table from '../../examples/table';
import SortableHeader from '../../examples/sortable-header';
import MetricCard from '../../examples/metric-card';
import TimeSeriesChart from '../../examples/time-series-chart';
import Typography from '../../examples/typography';
import Alert from '../../examples/alert';
import Empty from '../../examples/empty';
import Skeleton from '../../examples/skeleton';
import Spinner from '../../examples/spinner';
import Progress from '../../examples/progress';
import Toast from '../../examples/toast';
import ActivityFeed from '../../examples/activity-feed';
import FilterChip from '../../examples/filter-chip';
import SelectionBar from '../../examples/selection-bar';
import DropdownMenu from '../../examples/dropdown-menu';
import Popover from '../../examples/popover';
import Tooltip from '../../examples/tooltip';
import ContextMenu from '../../examples/context-menu';
import HoverCard from '../../examples/hover-card';
import Dialog from '../../examples/dialog';
import AlertDialog from '../../examples/alert-dialog';
import Sheet from '../../examples/sheet';
import Drawer from '../../examples/drawer';
import Workspace from '../../examples/workspace';
import Sidebar from '../../examples/sidebar';
import CommandMenu from '../../examples/command-menu';
import IssueList from '../../examples/issue-list';
import IssueBoard from '../../examples/issue-board';
import Inbox from '../../examples/inbox';
import ViewToolbar from '../../examples/view-toolbar';
import DataTable from '../../examples/data-table';
import RecordComposer from '../../examples/record-composer';
import RecordInspector from '../../examples/record-inspector';
import WorkspaceSetup from '../../examples/workspace-setup';
import Settings from '../../examples/settings';
import Members from '../../examples/members';
import AuditLog from '../../examples/audit-log';
import AppShell from '../../examples/app-shell';
import AppSidebar from '../../examples/app-sidebar';
import SidebarHeader from '../../examples/sidebar-header';
import SidebarFooter from '../../examples/sidebar-footer';
import SidebarGroup from '../../examples/sidebar-group';
import SidebarItem from '../../examples/sidebar-item';
import AppSwitcher from '../../examples/app-switcher';
import ThemeToggle from '../../examples/theme-toggle';
import ThemeSwitch from '../../examples/theme-switch';
import AppHeader from '../../examples/app-header';
import HeaderAction from '../../examples/header-action';
import StatusBar from '../../examples/status-bar';
import StatusChip from '../../examples/status-chip';
import PageTitle from '../../examples/page-title';
import StatGroup from '../../examples/stat-group';
import Stat from '../../examples/stat';
import SectionCard from '../../examples/section-card';
import SectionLabel from '../../examples/section-label';
import Rows from '../../examples/rows';
import ListRow from '../../examples/list-row';
import KeyValueRow from '../../examples/key-value-row';
import MeterRow from '../../examples/meter-row';
import OverviewGrid from '../../examples/overview-grid';
import Gauge from '../../examples/gauge';
import IconStack from '../../examples/icon-stack';
import PageSkeleton from '../../examples/page-skeleton';
import LoadingLine from '../../examples/loading-line';
import SaveStatus from '../../examples/save-status';
import ApprovalCard from '../../examples/approval-card';
import TaskRows from '../../examples/task-rows';
import ThinkingSteps from '../../examples/thinking-steps';
import TypingBubble from '../../examples/typing-bubble';
import TextDiff from '../../examples/text-diff';
import SubmitButton from '../../examples/submit-button';
import CopyContent from '../../examples/copy-content';
import LiveTime from '../../examples/live-time';
import NavigationTabs from '../../examples/navigation-tabs';
import WorkspaceSections from '../../examples/workspace-sections';
import WorkspaceDialog from '../../examples/workspace-dialog';
import NavSearch from '../../examples/nav-search';
import PhotoCropper from '../../examples/photo-cropper';
import EventCalendar from '../../examples/event-calendar';
import AppStarter from '../../examples/app-starter';
import OverviewPage from '../../examples/overview-page';
import ListPage from '../../examples/list-page';
import DetailPage from '../../examples/detail-page';
import SettingsPage from '../../examples/settings-page';
export const previews: Record<string, React.ComponentType> = {
  'app-shell': AppShell,
  'app-sidebar': AppSidebar,
  'sidebar-header': SidebarHeader,
  'sidebar-footer': SidebarFooter,
  'sidebar-group': SidebarGroup,
  'sidebar-item': SidebarItem,
  'app-switcher': AppSwitcher,
  'theme-toggle': ThemeToggle,
  'theme-switch': ThemeSwitch,
  'app-header': AppHeader,
  'header-action': HeaderAction,
  'status-bar': StatusBar,
  'status-chip': StatusChip,
  'page-title': PageTitle,
  'stat-group': StatGroup,
  'stat': Stat,
  'section-card': SectionCard,
  'section-label': SectionLabel,
  'rows': Rows,
  'list-row': ListRow,
  'key-value-row': KeyValueRow,
  'meter-row': MeterRow,
  'overview-grid': OverviewGrid,
  'gauge': Gauge,
  'icon-stack': IconStack,
  'page-skeleton': PageSkeleton,
  'loading-line': LoadingLine,
  'save-status': SaveStatus,
  'approval-card': ApprovalCard,
  'task-rows': TaskRows,
  'thinking-steps': ThinkingSteps,
  'typing-bubble': TypingBubble,
  'text-diff': TextDiff,
  'submit-button': SubmitButton,
  'copy-content': CopyContent,
  'live-time': LiveTime,
  'navigation-tabs': NavigationTabs,
  'workspace-sections': WorkspaceSections,
  'workspace-dialog': WorkspaceDialog,
  'nav-search': NavSearch,
  'photo-cropper': PhotoCropper,
  'event-calendar': EventCalendar,
  'app-starter': AppStarter,
  'overview-page': OverviewPage,
  'list-page': ListPage,
  'detail-page': DetailPage,
  'settings-page': SettingsPage,
  index: Quickstart,
  button: Button,
  'icon-button': IconButton,
  toggle: Toggle,
  'toggle-group': ToggleGroup,
  'button-group': ButtonGroup,
  input: Input,
  label: Label,
  textarea: Textarea,
  field: Field,
  'input-group': InputGroup,
  'input-otp': InputOTP,
  'number-input': NumberInput,
  checkbox: Checkbox,
  'radio-group': RadioGroup,
  select: Select,
  switch: Switch,
  slider: Slider,
  'inline-edit': InlineEdit,
  'file-dropzone': FileDropzone,
  combobox: Combobox,
  'multi-select': MultiSelect,
  calendar: Calendar,
  'date-picker': DatePicker,
  'date-range-picker': DateRangePicker,
  'color-swatch-picker': ColorSwatchPicker,
  'icon-picker': IconPicker,
  breadcrumb: Breadcrumb,
  pagination: Pagination,
  tabs: Tabs,
  link: Link,
  container: Container,
  card: Card,
  'scroll-area': ScrollArea,
  separator: Separator,
  collapsible: Collapsible,
  accordion: Accordion,
  'aspect-ratio': AspectRatio,
  'split-pane': SplitPane,
  avatar: Avatar,
  badge: Badge,
  kbd: Kbd,
  table: Table,
  'sortable-header': SortableHeader,
  'metric-card': MetricCard,
  'time-series-chart': TimeSeriesChart,
  typography: Typography,
  alert: Alert,
  empty: Empty,
  skeleton: Skeleton,
  spinner: Spinner,
  progress: Progress,
  toast: Toast,
  'activity-feed': ActivityFeed,
  'filter-chip': FilterChip,
  'selection-bar': SelectionBar,
  'dropdown-menu': DropdownMenu,
  popover: Popover,
  tooltip: Tooltip,
  'context-menu': ContextMenu,
  'hover-card': HoverCard,
  dialog: Dialog,
  'alert-dialog': AlertDialog,
  sheet: Sheet,
  drawer: Drawer,
  workspace: Workspace,
  sidebar: Sidebar,
  'command-menu': CommandMenu,
  'issue-list': IssueList,
  'issue-board': IssueBoard,
  inbox: Inbox,
  'view-toolbar': ViewToolbar,
  'data-table': DataTable,
  'audit-log': AuditLog,
  'members': Members,
  'settings': Settings,
  'workspace-setup': WorkspaceSetup,
  'record-composer': RecordComposer,
  'record-inspector': RecordInspector,
};
