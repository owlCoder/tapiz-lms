import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SidePanel, Button, FileText, Plus, Check, X } from "@tapizlabs/ui";
import { InfoBanner } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useNamespace } from "../../i18n/useNamespace";
import { useTranslation } from "react-i18next";
import { useToast } from "../../shared/hooks/useToast";
import { AdminNewsPostsSection, NewsComposer } from "../../features/news/components";
import { useAdminNewsManager } from "../../features/news/hooks";

export default function AdminNewsPage() {
  const { t } = useNamespace("admin");
  const { t: tc } = useTranslation("common");
  const { showToast } = useToast();
  const manager = useAdminNewsManager({ t, showToast });

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          title={t("news.pageTitle")}
          subtitle={t("news.subtitle")}
          icon={<FileText size={20} />}
          actions={(
            <Button variant="primary" size="md" icon={<Plus size={14} />} onClick={manager.openCreate}>
              {t("news.openComposer")}
            </Button>
          )}
          aside={<InfoBanner text={t("news.banner")} />}
        />

        <section>
          <SectionHeader num="01" title={t("news.sectionKicker")} />

          <AdminNewsPostsSection
            t={t}
            query={manager.query}
            onQueryChange={manager.setQuery}
            loading={manager.loading}
            posts={manager.posts}
            filteredPosts={manager.filteredPosts}
            onEdit={manager.openEdit}
            onTogglePublish={(id, next) => void manager.togglePublish(id, next)}
            onDelete={(id) => void manager.removePost(id)}
          />
        </section>
      </div>

      <SidePanel
        isOpen={manager.showComposer}
        onClose={manager.closeComposer}
        title={manager.editingId ? t("news.editPost") : t("news.newPost")}
        subtitle={t("news.sectionKicker")}
        icon={<FileText size={18} />}
        width="lg"
        closeLabel={tc("common.cancel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button fullWidth icon={<Check size={14} />} onClick={() => void manager.submitPost()} loading={manager.saving}>
              {manager.editingId ? t("news.updatePost") : t("news.create")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={manager.closeComposer}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        <NewsComposer
          title={manager.title}
          summary={manager.summary}
          contentMarkdown={manager.contentMarkdown}
          type={manager.type}
          typeOptions={manager.typeOptions}
          formError={manager.formError}
          imageBusy={manager.imageBusy}
          previewHtml={manager.previewHtml}
          onTitleChange={manager.setTitle}
          onSummaryChange={manager.setSummary}
          onContentChange={manager.setContentMarkdown}
          onTypeChange={manager.setType}
          onAddImage={(file) => void manager.onAddImage(file)}
          t={t}
        />
      </SidePanel>
    </>
  );
}


