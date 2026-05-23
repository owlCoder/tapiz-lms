import { useTranslation } from "react-i18next";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { CheckSquare } from "../../shared/components/icons";
import { useTodos, useTodoMutations } from "../../features/todos/hooks/useTodos";
import { TodoList } from "../../features/todos/components/TodoList";
import { TodoAddForm } from "../../features/todos/components/TodoAddForm";
import { useToast } from "../../shared/hooks/useToast";

export default function TodosPage() {
  const { t } = useTranslation("misc");
  const { data: todos = [], isLoading } = useTodos();
  const { create, toggle, updateContent, remove } = useTodoMutations();
  const { showToast } = useToast();

  const handleCreate = async (content: string) => {
    try {
      await create(content);
      showToast(t("todos.successCreate"), true);
    } catch {
      showToast(t("todos.errorCreate"), false);
    }
  };

  const handleToggle = async (id: number, isDone: boolean) => {
    try {
      await toggle(id, isDone);
    } catch {
      showToast(t("todos.errorUpdate"), false);
    }
  };

  const handleUpdate = async (id: number, content: string) => {
    try {
      await updateContent(id, content);
      showToast(t("todos.successEdit"), true);
    } catch {
      showToast(t("todos.errorEdit"), false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await remove(id);
      showToast(t("todos.successDelete"), true);
    } catch {
      showToast(t("todos.errorDelete"), false);
    }
  };

  const doneCount = todos.filter((t) => t.is_done).length;

  return (
    <Layout>
      <div className="space-y-5">
        <PageHeader
          icon={<CheckSquare size={18} className="text-primary-300 mt-1" />}
          title={t("todos.title")}
          subtitle={
            todos.length > 0
              ? t("todos.subtitleProgress", { done: doneCount, total: todos.length })
              : t("todos.subtitle")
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
