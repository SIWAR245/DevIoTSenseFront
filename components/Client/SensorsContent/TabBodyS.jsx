import React from 'react';
import Image from 'next/image';
import export1 from '../../../public/assets/Table/export.svg';

const TableBodyS = ({ tableData, selectedRows, handleCheckboxChange }) => {

  const handleExportClick = () => {
  };

  return (
    <>
      <tbody className='darkgrey'>
        {tableData.map((row, index) => (
          <tr key={index} className="table-row-box nunito f12">
            <td>
              <input
                type="checkbox"
                className="custom-checkbox"
                checked={selectedRows.includes(row._id)}
                onChange={() => handleCheckboxChange(row._id)}
              />
            </td>
            <td><div className="box-cell f12 center">{row.sensorReference}</div></td>
            <td className='pl23 center'>{row.sensorName}</td>
            <td className='pl23 center'><div className="box-cell f12 center">{row.unit}</div></td>
            <td className='pl23 center'>{row.rangeMin}</td>
            <td className='center'>{row.rangeMax}</td>
            <td className='pl23 center'>{row.thresholdMin}</td>
            <td className='pl23 center'>{row.thresholdMax}</td>
            <td className='pl23 center'>
              <div className={`box-cell f12 ${row.state === 'Enabled' ? 'box-cellE' : 'box-cellD'}`}>{row.state}</div>
            </td>
            <td className='pl23 center'>
              <div className={`box-cell f12 ${row.pulse === 'Yes' ? 'box-cellE' : 'box-cellD'}`}>{row.pulse}</div>
            </td>
            <td className='pl23 center'>{row.startIndex}</td>
            <td className='pl23 center'>{row.coefficient}</td>
            <td className='pl23 center'>{row.params}</td>
            <td className='text-center pl23'>
              <div className="flex justify-center">
                <button onClick={() => handleExportClick()}>
                  <Image src={export1} alt='export' width={20} height={20} />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </>
  );
};

export default TableBodyS;
