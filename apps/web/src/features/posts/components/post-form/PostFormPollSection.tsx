import { useTranslation } from "react-i18next";
import { Button, Input, Plus, Switch, Trash } from "@tapizlabs/ui";
import { POST_LABEL_CLASSNAME } from "./constants";
import { DateTimeField } from "../../../../shared/components/ui/date/DateTimeField";

interface PostFormPollSectionProps {
  hasPoll: boolean;
  onTogglePoll: () => void;
  pollOptions: string[];
  onPollOptionChange: (index: number, value: string) => void;
  onAddPollOption: () => void;
  onRemovePollOption: (index: number) => void;
  pollClosesAt: string;
  onPollClosesAtChange: (value: string) => void;
}

const MAX_POLL_OPTIONS = 10;

export function PostFormPollSection({
  hasPoll, onTogglePoll, pollOptions, onPollOptionChange, onAddPollOption, onRemovePollOption, pollClosesAt, onPollClosesAtChange,
}: PostFormPollSectionProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-3">
      <Switch checked={hasPoll} onChange={onTogglePoll} label={t("posts.poll.addToggle")} />

      {hasPoll && (
        <>
          <div className="flex flex-col gap-1.5">
            <span className={POST_LABEL_CLASSNAME}>{t("posts.poll.optionsLabel")}</span>
            {pollOptions.map((option, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <div className="min-w-0 flex-1">
                  <Input
                    value={option}
                    onChange={(event) => onPollOptionChange(index, event.target.value)}
                    placeholder={t("posts.poll.optionPlaceholder", { number: index + 1 })}
                    aria-label={t("posts.poll.optionPlaceholder", { number: index + 1 })}
                  />
                </div>
                {pollOptions.length > 2 && (
                  <Button type="button" variant="ghost" size="sm" icon={<Trash size={15} />} onClick={() => onRemovePollOption(index)} title={t("posts.poll.removeOption")} aria-label={t("posts.poll.removeOption")} />
                )}
              </div>
            ))}
            {pollOptions.length < MAX_POLL_OPTIONS && (
              <Button type="button" variant="ghost" size="sm" className="self-start" icon={<Plus size={14} />} onClick={onAddPollOption}>
                {t("posts.poll.addOption")}
              </Button>
            )}
          </div>

          <label className="flex flex-col gap-1.5">
            <span className={POST_LABEL_CLASSNAME}>{t("posts.poll.closesAtLabel")}</span>
            <DateTimeField value={pollClosesAt} onChange={onPollClosesAtChange} defaultTime="23:59" />
          </label>
        </>
      )}
    </div>
  );
}
