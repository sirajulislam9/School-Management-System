import React, { useState, useEffect } from 'react';
import axios from 'axios';

const ParentResults = () => {
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedResult, setSelectedResult] = useState(null);

  useEffect(() => {
    fetchChildren();
  }, []);

  useEffect(() => {
    if (selectedChild) {
      fetchChildResults(selectedChild._id);
    }
  }, [selectedChild]);

  const fetchChildren = async () => {
    try {
      // Get parent profile to find children
      const parentResponse = await axios.get('/api/parents/profile', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      if (parentResponse.data.children && parentResponse.data.children.length > 0) {
        const childrenData = await Promise.all(
          parentResponse.data.children.map(async (child) => {
            const studentResponse = await axios.get(`/api/students/student/${child._id}`, {
              headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            return studentResponse.data;
          })
        );
        setChildren(childrenData);
        if (childrenData.length > 0) {
          setSelectedChild(childrenData[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching children:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChildResults = async (childId) => {
    try {
      const response = await axios.get(`/api/results/student/${childId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setResults(response.data);
    } catch (error) {
      console.error('Error fetching child results:', error);
      setResults([]);
    }
  };

  const downloadReportCard = async (resultId) => {
    try {
      const response = await axios.get(`/api/reports/report-card/${resultId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report-card.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading report card:', error);
      alert('Error downloading report card');
    }
  };

  const downloadTranscript = async (childId) => {
    try {
      const response = await axios.get(`/api/reports/transcript/${childId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transcript.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading transcript:', error);
      alert('Error downloading transcript');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  if (children.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <p className="text-gray-500 text-lg">No children found associated with your account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Children's Results</h1>
      </div>

      {/* Child Selector */}
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Child</label>
        <select
          value={selectedChild?._id || ''}
          onChange={(e) => {
            const child = children.find(c => c._id === e.target.value);
            setSelectedChild(child);
          }}
          className="border border-gray-300 rounded px-3 py-2 w-full md:w-64"
        >
          {children.map(child => (
            <option key={child._id} value={child._id}>
              {child.name} - {child.class}
            </option>
          ))}
        </select>
      </div>

      {selectedChild && (
        <>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">{selectedChild.name}'s Results</h2>
            <button
              onClick={() => downloadTranscript(selectedChild._id)}
              className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
            >
              Download Transcript
            </button>
          </div>

          {results.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-500 text-lg">No results available for {selectedChild.name} yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((result) => (
                <div key={result._id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">
                        {result.academicYear} - {result.semester}
                      </h3>
                      <p className="text-gray-600">{result.class.name}</p>
                    </div>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      result.status === 'pass'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {result.status}
                    </span>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Overall GPA:</span>
                      <span className="font-semibold">{result.overallGPA?.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Overall Grade:</span>
                      <span className="font-semibold">{result.overallGrade}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Percentage:</span>
                      <span className="font-semibold">{result.overallPercentage?.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Rank:</span>
                      <span className="font-semibold">{result.rank || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-2">Subject Results</h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {result.subjectResults.map((sr, index) => (
                        <div key={index} className="flex justify-between text-sm">
                          <span className="text-gray-600 truncate">{sr.subject.name}</span>
                          <span className="font-medium">{sr.finalGrade} ({sr.finalPercentage?.toFixed(1)}%)</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex space-x-2">
                    <button
                      onClick={() => downloadReportCard(result._id)}
                      className="flex-1 bg-blue-500 hover:bg-blue-700 text-white text-sm font-bold py-2 px-4 rounded"
                    >
                      Report Card
                    </button>
                    <button
                      onClick={() => setSelectedResult(result)}
                      className="flex-1 bg-gray-500 hover:bg-gray-700 text-white text-sm font-bold py-2 px-4 rounded"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Result Details Modal */}
      {selectedResult && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white max-h-screen overflow-y-auto">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Result Details - {selectedResult.academicYear} {selectedResult.semester}
                </h3>
                <button
                  onClick={() => setSelectedResult(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-6">
                {/* Overall Summary */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-3">Overall Summary</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{selectedResult.overallGPA?.toFixed(2)}</div>
                      <div className="text-sm text-gray-600">GPA</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{selectedResult.overallGrade}</div>
                      <div className="text-sm text-gray-600">Grade</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{selectedResult.overallPercentage?.toFixed(2)}%</div>
                      <div className="text-sm text-gray-600">Percentage</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">{selectedResult.rank || 'N/A'}</div>
                      <div className="text-sm text-gray-600">Rank</div>
                    </div>
                  </div>
                </div>

                {/* Subject Details */}
                <div>
                  <h4 className="font-semibold mb-3">Subject Details</h4>
                  <div className="space-y-3">
                    {selectedResult.subjectResults.map((sr, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex justify-between items-center mb-2">
                          <h5 className="font-medium">{sr.subject.name}</h5>
                          <span className="text-lg font-bold">{sr.finalGrade}</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Percentage:</span>
                            <span className="font-medium ml-1">{sr.finalPercentage?.toFixed(2)}%</span>
                          </div>
                          <div>
                            <span className="text-gray-600">GPA:</span>
                            <span className="font-medium ml-1">{sr.gpa?.toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Teacher:</span>
                            <span className="font-medium ml-1">{sr.teacher.name}</span>
                          </div>
                        </div>

                        {/* Grade Breakdown */}
                        <div className="mt-3">
                          <h6 className="text-sm font-medium text-gray-700 mb-2">Grade Breakdown</h6>
                          <div className="space-y-1">
                            {sr.grades.map((grade, gradeIndex) => (
                              <div key={gradeIndex} className="flex justify-between text-xs bg-gray-50 p-2 rounded">
                                <span>{grade.examType} - {grade.examName}</span>
                                <span>{grade.marksObtained}/{grade.totalMarks} ({grade.percentage?.toFixed(1)}%) - {grade.grade}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional Info */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-3">Additional Information</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Total Subjects:</span>
                      <span className="font-medium ml-1">{selectedResult.totalSubjects}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Passed:</span>
                      <span className="font-medium ml-1 text-green-600">{selectedResult.passedSubjects}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Failed:</span>
                      <span className="font-medium ml-1 text-red-600">{selectedResult.failedSubjects}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Attendance:</span>
                      <span className="font-medium ml-1">{selectedResult.attendancePercentage || 0}%</span>
                    </div>
                  </div>
                  {selectedResult.comments && (
                    <div className="mt-3">
                      <span className="text-gray-600">Comments:</span>
                      <p className="mt-1 text-sm">{selectedResult.comments}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => downloadReportCard(selectedResult._id)}
                  className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded mr-2"
                >
                  Download Report Card
                </button>
                <button
                  onClick={() => setSelectedResult(null)}
                  className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentResults;