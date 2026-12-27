import { TodoList, useTodoMutations, useTodos } from "../../features/todos";
import { useNamespace } from "../../i18n/useNamespace";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { useToast } from "../../shared/hooks/useToast";

export default function TodosPage() {
  const { t } = useNamespace("misc");
  const { data: todos = [], isLoading } = useTodos();
  const { create, toggle, updateContent, remove } = useTodoMutations();
  const { showToast } = useToast();
  const done = todos.filter((todo) => todo.is_done).length;

  const run = async (action: () => Promise<unknown>, errorKey: string) => {
    try {
      await action();
    } catch {
      showToast(t(errorKey), false);
    }
  };

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("todos.title")} subtitle={todos.length > 0 ? t("todos.subtitleProgress", { done, total: todos.length }) : undefined} />
      <TodoList
        todos={todos}
        loading={isLoading}
        onCreate={(content) => void run(() => create(content), "todos.errorCreate")}
        onToggle={(id, isDone) => void run(() => toggle(id, isDone), "todos.errorUpdate")}
        onUpdate={(id, content) => void run(() => updateContent(id, content), "todos.errorEdit")}
        onDelete={(id) => void run(() => remove(id), "todos.errorDelete")}
      />
    </div>
  );
}
