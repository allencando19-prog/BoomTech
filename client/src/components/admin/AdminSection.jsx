import AdminDashboard from './AdminDashboard.jsx'
import BuildManager from './BuildManager.jsx'
import GameManager from './GameManager.jsx'
import PlayManager from './PlayManager.jsx'
import UserManager from './UserManager.jsx'
import AuditLogs from './AuditLogs.jsx'
import RecycleBin from './RecycleBin.jsx'

function AdminSection({ section, user }) {
  if (section === 'game-management') return <GameManager />
  if (section === 'build-management') return <BuildManager />
  if (section === 'play-management') return <PlayManager />
  if (section === 'user-management') return <UserManager currentUser={user} />
  if (section === 'audit-logs') return <AuditLogs />
  if (section === 'recycle-bin') return <RecycleBin />
  return <AdminDashboard />
}

export default AdminSection
