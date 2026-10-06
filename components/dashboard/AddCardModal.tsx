"use client";

interface AddCardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddCardModal({ isOpen, onClose }: AddCardModalProps) {
  if (!isOpen) return null;

  return (
    <div className="flex fixed inset-0 bg-black/60 z-50 items-center justify-center p-4">
      <div className="flex flex-col gap-4 bg-neutral-900 border border-neutral-700 p-6 rounded-xl w-full max-w-sm">
        <div className="flex justify-between ">
          <h3>Add New Card</h3>
          <button onClick={onClose} className="cursor-pointer">
            ✕
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <label>title</label>
          <input type="text" className="border"></input>
          <label>link</label>
          <input type="text" className="border"></input>
          <button
            onClick={onClose}
            className="mt-2 p-2 rounded-md hover:bg-neutral-300 bg-neutral-200 text-black"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
