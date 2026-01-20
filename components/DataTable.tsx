
import React from 'react';
import { Interaction } from '../types';

interface DataTableProps {
  data: Interaction[];
  onAdd: (interaction: Interaction) => void;
}

export const DataTable: React.FC<DataTableProps> = ({ data, onAdd }) => {
  const [newInteraction, setNewInteraction] = React.useState<Interaction>({
    userId: 'U1',
    itemId: 'M6',
    rating: 5
  });

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-xl font-bold mb-4 text-indigo-400">Interaction Data</h3>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400 border-b border-slate-700">
            <tr>
              <th className="pb-2">User ID</th>
              <th className="pb-2">Item ID</th>
              <th className="pb-2 text-center">Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {data.slice(-8).map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-700/50 transition-colors">
                <td className="py-2 font-mono">{row.userId}</td>
                <td className="py-2 font-mono">{row.itemId}</td>
                <td className="py-2 text-center">
                  <span className="bg-slate-900 px-2 py-1 rounded text-yellow-500 font-bold">
                    {row.rating}★
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 pt-6 border-t border-slate-700">
        <h4 className="text-sm font-semibold mb-3 text-slate-300">Add Interaction</h4>
        <div className="grid grid-cols-3 gap-2">
          <input
            className="bg-slate-900 border border-slate-700 rounded p-2 text-xs"
            placeholder="User ID"
            value={newInteraction.userId}
            onChange={e => setNewInteraction({...newInteraction, userId: e.target.value})}
          />
          <input
            className="bg-slate-900 border border-slate-700 rounded p-2 text-xs"
            placeholder="Item ID"
            value={newInteraction.itemId}
            onChange={e => setNewInteraction({...newInteraction, itemId: e.target.value})}
          />
          <select
            className="bg-slate-900 border border-slate-700 rounded p-2 text-xs"
            value={newInteraction.rating}
            onChange={e => setNewInteraction({...newInteraction, rating: Number(e.target.value)})}
          >
            {[1,2,3,4,5].map(v => <option key={v} value={v}>{v} Stars</option>)}
          </select>
        </div>
        <button 
          onClick={() => onAdd(newInteraction)}
          className="w-full mt-3 bg-indigo-600 hover:bg-indigo-500 py-2 rounded font-semibold text-sm transition-colors"
        >
          Inject Data Point
        </button>
      </div>
    </div>
  );
};
