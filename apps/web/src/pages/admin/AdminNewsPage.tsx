import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { FileText, Plus } from "../../shared/components/icons";
import { useNamespace } from "../../i18n/useNamespace";
import { useToast } from "../../shared/hooks/useToast";
import { AdminNewsPostsSection, NewsComposer } from "../../features/news/components";
import { useAdminNewsManager } from "../../features/news/hooks";

export default function AdminNewsPage() {
  const { t } = useNamespace("admin");
  const { showToast } = useToast();
  const manager = useAdminNewsManager({ t, showToast });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          title={t("news.pageTitle")}
          subtitle={t("news.subtitle")}
          icon={<FileText size={20} />}
          action={(
            <Button variant="primary" size="md" icon={<Plus size={14} />} onClick={manager.openCreate}>
              {t("news.openComposer")}
            </Button>
          )}
        />

        <InfoBanner text={t("news.banner")} />

        <section>
          <SectionHeader num="01" title={t("news.sectionKicker")} />

          {manager.showComposer && (
            <NewsComposer
              editingId={manager.editingId}
              title={manager.title}
              summary={manager.summary}
              contentMarkdown={manager.contentMarkdown}
              type={manager.type}
              typeOptions={manager.typeOptions}
              formError={manager.formError}
              imageBusy={manager.imageBusy}
              previewHtml={manager.previewHtml}
              saving={manager.saving}
              onTitleChange={manager.setTitle}
              onSummaryChange={manager.setSummary}
              onContentChange={manager.setContentMarkdown}
              onTypeChange={manager.setType}
              onAddImage={(file) => void manager.onAddImage(file)}
              onCancel={manager.closeComposer}
              onSubmit={() => void manager.submitPost()}
              t={t}
            />
          )}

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
    </Layout>
  );
}
