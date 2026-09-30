import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { accessErrorMessage } from '../../features/access-management/api/accessQueries'
import UserBottomPanel from '../../features/access-management/components/UserBottomPanel'
import UserDeleteDialog from '../../features/access-management/components/UserDeleteDialog'
import UserFormModal from '../../features/access-management/components/UserFormModal'
import UserTable from '../../features/access-management/components/UserTable'
import UserToolbar from '../../features/access-management/components/UserToolbar'
import { useCreateUser, useDeleteUser, useUpdateUser } from '../../features/access-management/hooks/useUserMutations'
import { useUsersQuery } from '../../features/access-management/hooks/useUserQueries'
import { matchesUserSearch } from '../../features/access-management/model/userSearch'
import type { UserSearchColumn, UserViewModel } from '../../features/access-management/types/access'

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: UserViewModel }

/** 편집 Modal — 대상 id 에 묶인 useUpdateUser 를 쓰기 위해 분리 */
function EditUserModal({ target, onClose }: { target: UserViewModel; onClose: () => void }) {
  const updateUser = useUpdateUser(target.id)
  return (
    <UserFormModal
      mode="edit"
      email={target.email}
      initialValue={{ name: target.name, organization: target.organization ?? '' }}
      isSubmitting={updateUser.isPending}
      onSubmit={(value) => updateUser.mutate(value, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

/**
 * 권한 관리 > 사용자 목록 (specs/027-permission-management US1·US2, ui-contract §2).
 * - breadcrumb·타이틀은 라우트 handle 로 AppLayout 이 렌더한다.
 * - ACCESS-API-UI-DIFF-002: GET /users 는 파라미터가 없어 전체를 받아 클라이언트가 검색·정렬·페이징한다.
 * - 생성 성공 → 상세로 이동(clarify Q3, 역할은 상세에서 부여). 삭제는 본인이면 경고 + 성공 시 logout(DIFF-009).
 * - 재조회 실패 시 이전 데이터를 숨기고 오류 상태만 표시한다(오류 위장 금지).
 */
export default function UserPage() {
  const navigate = useNavigate()
  const { user: me } = useAuth()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchColumn, setSearchColumn] = useState<UserSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<UserViewModel | null>(null)
  const [toolbarKey, setToolbarKey] = useState(0)

  const usersQuery = useUsersQuery()
  const createUser = useCreateUser()
  const deleteUser = useDeleteUser()
  const users = usersQuery.isError ? [] : (usersQuery.data ?? [])

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedUser = users.find((user) => user.id === selectedId) ?? null
  const filteredUsers = users.filter((user) => matchesUserSearch(user, searchKeyword, searchColumn))

  const clearSelectionIfFilteredOut = (keyword: string, column: UserSearchColumn) => {
    if (selectedUser !== null && !matchesUserSearch(selectedUser, keyword, column)) setRowSelection({})
  }

  const isSelf = (target: UserViewModel) => me?.id !== null && me?.id === target.id

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <UserToolbar
        key={toolbarKey}
        hasSelection={selectedUser !== null}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => selectedUser !== null && setFormModal({ mode: 'edit', target: selectedUser })}
        onClickDelete={() => setDeleteTarget(selectedUser)}
        onChangeSearchColumn={(column) => {
          setSearchColumn(column)
          clearSelectionIfFilteredOut(searchKeyword, column)
        }}
        onSearch={(keyword) => {
          setSearchKeyword(keyword)
          clearSelectionIfFilteredOut(keyword, searchColumn)
        }}
        isRefreshing={usersQuery.isFetching}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setRowSelection({})
          setToolbarKey((key) => key + 1)
          void usersQuery.refetch()
        }}
      />
      <div className="grid min-h-0 flex-1">
        <UserTable
          users={filteredUsers}
          searchApplied={searchKeyword !== ''}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          isLoading={usersQuery.isPending}
          isError={usersQuery.isError}
          errorMessage={usersQuery.isError ? accessErrorMessage(usersQuery.error, '사용자') : undefined}
        />
      </div>
      {selectedUser !== null && <UserBottomPanel user={selectedUser} onClickDetail={(user) => navigate(`/access/users/${user.id}`)} />}
      {formModal?.mode === 'create' && (
        <UserFormModal
          mode="create"
          isSubmitting={createUser.isPending}
          onSubmit={(value) =>
            createUser.mutate(value, {
              onSuccess: (created) => {
                setFormModal(null)
                navigate(`/access/users/${created.id}`)
              },
            })
          }
          onClose={() => setFormModal(null)}
        />
      )}
      {formModal?.mode === 'edit' && <EditUserModal target={formModal.target} onClose={() => setFormModal(null)} />}
      <UserDeleteDialog
        target={deleteTarget}
        isSelf={deleteTarget !== null && isSelf(deleteTarget)}
        isPending={deleteUser.isPending}
        onConfirm={(target) =>
          deleteUser.mutate(
            { userId: target.id, isSelf: isSelf(target) },
            {
              onSuccess: () => {
                setDeleteTarget(null)
                setRowSelection({})
              },
            },
          )
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
