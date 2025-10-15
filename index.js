
const apikey = 'ak_b38bfcc76a382f11ba4585e2a9e389ca943e0d7547ede79d';

function bloodPressureRiskScore(bloodPressure) {
  if(!bloodPressure) return 0;
  const [systolicStr, diastolicStr] = bloodPressure.split('/');
  const systolic = +systolicStr;
  const diastolic = +diastolicStr;
  if(!systolic || !diastolic) return 0;
  if (systolic < 120 && diastolic < 80) return 0;
  if (systolic < 130 && diastolic < 80) return 1;
  if ((systolic >= 130 && systolic < 140) || (diastolic >= 80 && diastolic < 90)) return 2;
  if (systolic >= 140 || diastolic >= 90) return 3;
}
function temperatureRiskScore(temperature) {
  if(typeof temperature !== 'number') return 0;
  if (temperature <= 99.5) return 0;
  if (temperature < 101) return 1;
  return 2;
}
function ageRiskScore(age) {
  if(typeof age !== 'number') return 0;
  if (age < 40) return 0;
  if (age <= 65) return 1;
  else return 2;
}
function isHighRiskPatient(item) {
  let totalScore = bloodPressureRiskScore(item.blood_pressure) + temperatureRiskScore(item.temperature) + ageRiskScore(item.age);
  if (totalScore >= 4) return true;
  return false;
}
function isFeverPatient(item) {
  if(typeof item.temperature != 'number') return false
  if (item.temperature >= 99.6) return true;
  return false;
}
function isDataQualityIssue(item) {
  if ( !item.blood_pressure || !item.temperature || !item.age) return true;
  const [systolicStr, diastolicStr] = item.blood_pressure.split('/');
  const systolic = +systolicStr;
  const diastolic = +diastolicStr;
  if(!systolic || !diastolic) return true;
  if( typeof item.age !== 'number' || typeof item.temperature !== 'number') return true;
  return false;
}

async function sleepOneSecond() {
  return new Promise((resolve,reject)=>{
    setTimeout(()=>{
      resolve()
    },8000)
  })
}

async function handleOnePage(pageNum, limit = 5, tries = 3) {
  return new Promise((resolve, reject) => {
    fetch(`https://assessment.ksensetech.com/api/patients?page=${pageNum}&limit=${limit}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apikey
      },
    })
    .then(response => response.json())
    .then(data => {
      if(data.data) {
        resolve(data)
      }
      else if(tries > 0) {
        sleepOneSecond().then(async()=>{
          const result = await handleOnePage(pageNum,tries - 1)
          resolve(result)
        })
      }
      else {
        reject(JSON.stringify(data))
      }
      
    }).catch(err=>{
      if(tries > 0) {
        sleepOneSecond().then(async()=>{
          const result = await handleOnePage(pageNum,tries - 1)
          resolve(result)
        })
      }
      else {
        reject(err)
      }
    })
  })
}

async function main() {
  try {
    let data = await handleOnePage(1,20)

    let patients = data.data;

    await sleepOneSecond()

    if(data.pagination.totalPages > 1) {
      for(let i = 2;i<=data.pagination.totalPages;i++) {
        let result = await handleOnePage(i,20);
        
        patients = [...patients,...result.data]
        await sleepOneSecond()
      }
    }


   
    let high_risk_patients = patients.filter(item=>isHighRiskPatient(item)).map(item=>item.patient_id)

    let fever_patients = patients.filter(item=>isFeverPatient(item)).map(item=>item.patient_id)

    let data_quality_issues = patients.filter(item=>isDataQualityIssue(item)).map(item=>item.patient_id)

    const results = {
      high_risk_patients,
      fever_patients,
      data_quality_issues
    };


    fetch('https://assessment.ksensetech.com/api/submit-assessment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apikey
      },
      body: JSON.stringify(results)
    })
    .then(response => response.json())
    .then(data => {
      console.log('Assessment Results:', data);
    });
  }
  catch(err) {
    console.log('err',err)
  }

  
  
}

main()



// fetch('https://assessment.ksensetech.com/api/patients', {
//   method: 'GET',
//   headers: {
//     'Content-Type': 'application/json',
//     'x-api-key': 'ak_b38bfcc76a382f11ba4585e2a9e389ca943e0d7547ede79d'
//   },
// })
// .then(response => response.json())
// .then(data => {
//   console.log(data);
//   let data0 = data.data;
//   const len = data0.length;
//   let item, high_risk_patients = [], fever_patients = [], data_quality_issues = [];
//   for(let i = 0 ; i < len ; i ++) {
//     item = data0[i];
//     if (isDataQualityIssue(item)) {
//       data_quality_issues.push(item['patient_id']);
//       continue;
//     }
//     if(isHighRiskPatient(item)) {
//       high_risk_patients.push(item['patient_id']);
//     }
//     if(isFeverPatient(item)) {
//       console.log('here');
//       fever_patients.push(item['patient_id']);
//     }
//   }
//   const results = {
//     high_risk_patients,
//     fever_patients,
//     data_quality_issues
//   }
  // fetch('https://assessment.ksensetech.com/api/submit-assessment', {
  //   method: 'POST',
  //   headers: {
  //     'Content-Type': 'application/json',
  //     'x-api-key': 'ak_b38bfcc76a382f11ba4585e2a9e389ca943e0d7547ede79d'
  //   },
  //   body: JSON.stringify(results)
  // })
  // .then(response => response.json())
  // .then(data => {
  //   console.log('Assessment Results:', data);
  // });
// })

// const results = {
//   high_risk_patients: ["DEMO002", "DEMO031"],
//   fever_patients: ["DEMO005", "DEMO021"],
//   data_quality_issues: ["DEMO004", "DEMO007"]
// };

// fetch('https://assessment.ksensetech.com/api/submit-assessment', {
//   method: 'POST',
//   headers: {
//     'Content-Type': 'application/json',
//     'x-api-key': YOUR_API_KEY
//   },
//   body: JSON.stringify(results)
// })
// .then(response => response.json())
// .then(data => {
//   console.log('Assessment Results:', data);
// });