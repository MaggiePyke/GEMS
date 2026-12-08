// One tick box for a filter, with its label and an optional explanation.
// Use "name" when the box is read from the form when it's sent, or
// "checked" + "onChange" when a component keeps track of it.
import type { Tag } from "@/data/tags";

export default function TagCheckbox({
  tag,
  name,
  checked,
  onChange,
}: {
  tag: Tag;
  name?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        name={name}
        value={tag.id}
        checked={checked}
        onChange={onChange && ((e) => onChange(e.target.checked))}
        className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600"
      />
      <span className="text-gray-800">
        <span className="font-medium">{tag.label}</span>
        {"hint" in tag && (
          <span className="block text-sm text-gray-500">{tag.hint}</span>
        )}
      </span>
    </label>
  );
}
