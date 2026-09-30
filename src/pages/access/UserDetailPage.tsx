import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Loading } from '@innogrid/ui'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { ACCESS_ID_PATTERN, accessErrorMessage, classifyAccessError } from '../../features/access-management/api/accessQueries'
import UserDeleteDialog from '../../features/access-management/components/UserDeleteDialog'
import UserFormModal from '../../features/access-management/components/UserFormModal'
import UserRolePanel from '../../features/access-management/components/UserRolePanel'
import UserStatusBadge from '../../features/access-management/components/UserStatusBadge'
import UserStatusDialog from '../../features/access-management/components/UserStatusDialog'
import { useChangeUserStatus, useDeleteUser, useUpdateUser } from '../../features/access-management/hooks/useUserMutations'
import { useUserQuery } from '../../features/access-management/hooks/useUserQueries'
import type { UserViewModel } from '../../features/access-management/types/access'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

function NotFoundMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{text}</p>
      <Link to="/access/users" className="text-[13px] text-status-positive underline">
        사용자 목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 사용자 상세 (specs/027-permission-management US1~US3, ui-contract §3).
 * - ACCESS-API-UI-DIFF-013: 비숫자 id 는 요청 없이 미존재. 로딩 / 404·403 / 기타(재시도) / 성공 분기.
 * - FR-013: 비밀번호는 어디에도 표시·입력하지 않는다.
 * - DIFF-009·010: 본인 대상 작업은 경고 확인창. 본인 삭제 성공 → logout(훅) → RequireAuth 가 /login 이동.
 */
export default function UserDetailPage() {
  const { userId = '' } = useParams()
  const navigate = useNavigate()
  const { user: me } = useAuth()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isStatusOpen, setIsStatusOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<UserViewModel | null>(null)

  const userQuery = useUserQuery(userId)
  const updateUser = useUpdateUser(userId)
  const changeStatus = useChangeUserStatus(userId)
  const deleteUser = useDeleteUser()

  if (!ACCESS_ID_PATTERN.test(userId)) {
    return <NotFoundMessage text="존재하지 않는 사용자입니다." />
  }

  if (userQuery.isPending) {
    return (
      <div className="flex items-center justify-center px-6 pb-6 pt-10">
        <Loading label="사용자 정보를 불러오는 중입니다." />
      </div>
    )
  }

  if (userQuery.isError) {
    const kind = classifyAccessError(userQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={accessErrorMessage(userQuery.error, '사용자')} />
    }
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {accessErrorMessage(userQuery.error, '사용자')}
        </p>
        <Button color="secondary" onClick={() => void userQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const user = userQuery.data
  const isSelf = me?.id !== null && me?.id === user.id

  const detailItems = [
    { label: '이메일', value: user.email },
    { label: '이름', value: user.name },
    { label: '소속 기관', value: user.organization ?? '-' },
    { label: '상태', value: <UserStatusBadge status={user.status} statusRaw={user.statusRaw} /> },
    { label: '생성일시', value: user.createdAt ?? '-' },
    { label: '사용자 ID', value: user.id },
  ]

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setIsStatusOpen(true)}>
          상태 변경
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(user)}>
          삭제
        </Button>
        {isSelf && <Badge color="neutral">본인</Badge>}
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={detailItems} />
      </ContentCard>
      <ContentCard title="역할">
        <UserRolePanel user={user} isSelf={isSelf} />
      </ContentCard>
      {isEditOpen && (
        <UserFormModal
          mode="edit"
          email={user.email}
          initialValue={{ name: user.name, organization: user.organization ?? '' }}
          isSubmitting={updateUser.isPending}
          onSubmit={(value) => updateUser.mutate(value, { onSuccess: () => setIsEditOpen(false) })}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      {isStatusOpen && (
        <UserStatusDialog
          target={user}
          isSelf={isSelf}
          isPending={changeStatus.isPending}
          onConfirm={(status) => changeStatus.mutate({ status, isSelf }, { onSuccess: () => setIsStatusOpen(false) })}
          onClose={() => setIsStatusOpen(false)}
        />
      )}
      <UserDeleteDialog
        target={deleteTarget}
        isSelf={isSelf}
        isPending={deleteUser.isPending}
        onConfirm={(target) =>
          deleteUser.mutate(
            { userId: target.id, isSelf },
            {
              onSuccess: () => {
                setDeleteTarget(null)
                // 본인 삭제는 logout 이 세션을 정리하고 RequireAuth 가 /login 으로 보낸다
                if (!isSelf) navigate('/access/users')
              },
            },
          )
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
