import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { CheckSquare } from "../../shared/components/icons";
import { useTodos, useTodoMutations } from "../../features/todos/hooks/useTodos";
import { TodoList } from "../../features/todos/components/TodoList";
import { TodoAddForm } from "../../features/todos/components/TodoAddForm";
import { useToast } from "../../shared/hooks/useToast";

export default function TodosPage() {
  const { data: todos = [], isLoading } = useTodos();
  const { create, toggle, updateContent, remove } = useTodoMutations();
  const { showToast } = useToast();

  const handleCreate = async (content: string) => {
    try {
      await create(content);
    } catch {
      showToast("Greška pri dodavanju zadatka.", false);
    }
  };

  const handleToggle = async (id: number, isDone: boolean) => {
    try {
      await toggle(id, isDone);
    } catch {
      showToast("Greška pri ažuriranju zadatka.", false);
    }
  };

  const handleUpdate = async (id: number, content: string) => {
    try {
      await updateContent(id, content);
    } catch {
      showToast("Greška pri izmeni zadatka.", false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await remove(id);
    } catch {
      showToast("Greška pri brisanju zadatka.", false);
    }
  };

  const doneCount = todos.filter((t) => t.isDone).length;

  return (
    <Layout>
      <div className="space-y-5 max-w-2xl">
        <PageHeader
          icon={<CheckSquare size={18} className="text-primary-300 mt-1" />}
          title="Moje obaveze"
          subtitle={
            todos.length > 0
              ? `${doneCount} / ${todos.length} završeno`
              : "Lična lista zadataka"
          }
        />

        <TodoAddForm onCreate={handleCreate} />

        {isLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded border border-border bg-ink-200"
              />
            ))}
          </div>
        ) : (
          <TodoList
            todos={todos}
            onToggle={handleToggle}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        )}
      </div>
    </Layout>
  );
}
