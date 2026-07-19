import { useTranslation } from "react-i18next";
import { Button, Switch } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { POST_INPUT_CLASSNAME, POST_LABEL_CLASSNAME } from "./constants";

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
  hasPoll,
  onTogglePoll,
  pollOptions,
  onPollOptionChange,
  onAddPollOption,
  onRemovePollOption,
  pollClosesAt,
  onPollClosesAtChange,
}: PostFormPollSectionProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex flex-col gap-2">
      <Switch checked={hasPoll} onChange={onTogglePoll} label={t("posts.poll.addToggle")} />

      {hasPoll && (
        <div className="flex flex-col gap-3 pl-1">
          <div className="flex flex-col gap-1.5">
            <label className={POST_LABEL_CLASSNAME}>{t("posts.poll.optionsLabel")}</label>
            {pollOptions.map((option, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={option}
                  onChange={(event) => onPollOptionChange(index, event.target.value)}
                  placeholder={t("posts.poll.optionPlaceholder", { number: index + 1 })}
                  className={POST_INPUT_CLASSNAME}
                />
                {pollOptions.length > 2 && (
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={<Icon.Trash size={12} />}
                    onClick={() => onRemovePollOption(index)}
                    title={t("posts.poll.removeOption")}
                  />
                )}
              </div>
            ))}
            {pollOptions.length < MAX_POLL_OPTIONS && (
              <Button variant="ghost" size="xs" icon={<Icon.Plus size={12} />} onClick={onAddPollOption}>
                {t("posts.poll.addOption")}
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className={POST_LABEL_CLASSNAME}>{t("posts.poll.closesAtLabel")}</label>
            <input
              type="datetime-local"
              value={pollClosesAt}
              onChange={(event) => onPollClosesAtChange(event.target.value)}
              className={POST_INPUT_CLASSNAME}
            />
          </div>
        </div>
      )}
    </div>
  );
}
