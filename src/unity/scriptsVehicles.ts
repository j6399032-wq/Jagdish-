export interface UnityFileEntry {
  path: string;
  category: 'Script' | 'Scene' | 'Prefab' | 'Config' | 'Docs' | 'AssetStub';
  content: string;
}

export const VEHICLE_CS_SCRIPTS: UnityFileEntry[] = [
  {
    path: 'Assets/Scripts/Vehicles/VehicleController.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Vehicles
{
    public enum VehicleCategory
    {
        Tractor,
        Harvester,
        Car,
        SUV,
        Bus,
        Truck,
        TwoWheeler,
        AutoRickshaw,
        Police
    }

    [RequireComponent(typeof(Rigidbody))]
    public class VehicleController : MonoBehaviour
    {
        [Header("Vehicle Identity")]
        public string vehicleId = "tractor_green";
        public string displayName = "Bharat Shakti 575 DI";
        public string brandName = "Bharat Shakti";
        public VehicleCategory category = VehicleCategory.Tractor;
        public string numberPlate = "MH 12 BT 2026";
        public Color paintColor = new Color(0.11f, 0.56f, 0.24f);

        [Header("Wheel Colliders & Visuals")]
        public WheelCollider frontLeftWheel;
        public WheelCollider frontRightWheel;
        public WheelCollider rearLeftWheel;
        public WheelCollider rearRightWheel;
        public Transform frontLeftMesh;
        public Transform frontRightMesh;
        public Transform rearLeftMesh;
        public Transform rearRightMesh;

        [Header("Engine & Transmission")]
        public float maxMotorTorque = 2400f;
        public float maxBrakeTorque = 4200f;
        public float maxSteerAngle = 34f;
        public float topSpeedKmh = 48f;
        public bool allWheelDrive = true;
        public int currentGear = 1; // -1 = Reverse, 0 = Neutral, 1..5 = Forward
        public float[] gearRatios = { 3.2f, 2.3f, 1.65f, 1.25f, 1.0f };
        public float engineRPM { get; private set; }
        public float currentSpeedKmh { get; private set; }

        [Header("Suspension & Center of Mass")]
        public Vector3 centerOfMassOffset = new Vector3(0f, -0.45f, 0.1f);
        public float antiRollForce = 5500f;

        [Header("Lights & Indicators")]
        public Light[] headLights;
        public Light[] brakeLights;
        public GameObject leftIndicatorObj;
        public GameObject rightIndicatorObj;
        public bool headlightsOn;
        public bool leftIndicatorOn;
        public bool rightIndicatorOn;

        [Header("Audio & Systems")]
        public FuelManager fuelManager;
        public VehicleDamageSystem damageSystem;
        public Transform driverSeatPoint;
        public Transform exitPoint;
        public Transform steeringWheelTransform;

        private Rigidbody rb;
        private float throttleInput;
        private float steerInput;
        private bool handbrakeActive;
        private bool engineRunning = true;
        private float indicatorTimer;
        private float mudDragMultiplier = 1f;

        private void Awake()
        {
            rb = GetComponent<Rigidbody>();
            rb.centerOfMass += centerOfMassOffset;
            if (!fuelManager) fuelManager = GetComponent<FuelManager>();
            if (!damageSystem) damageSystem = GetComponent<VehicleDamageSystem>();
        }

        public void SetInputs(float throttle, float steer, bool handbrake)
        {
            throttleInput = Mathf.Clamp(throttle, -1f, 1f);
            steerInput = Mathf.Clamp(steer, -1f, 1f);
            handbrakeActive = handbrake;
        }

        public void ShiftGear(int targetGear)
        {
            currentGear = Mathf.Clamp(targetGear, -1, gearRatios.Length);
        }

        public void ToggleHeadlights()
        {
            headlightsOn = !headlightsOn;
            if (headLights == null) return;
            foreach (var l in headLights)
            {
                if (l != null) l.enabled = headlightsOn;
            }
        }

        public void ToggleLeftIndicator()
        {
            leftIndicatorOn = !leftIndicatorOn;
            if (leftIndicatorOn) rightIndicatorOn = false;
        }

        public void ToggleRightIndicator()
        {
            rightIndicatorOn = !rightIndicatorOn;
            if (rightIndicatorOn) leftIndicatorOn = false;
        }

        public void SetMudResistance(float multiplier)
        {
            mudDragMultiplier = Mathf.Clamp(multiplier, 0.35f, 1.5f);
        }

        private void FixedUpdate()
        {
            currentSpeedKmh = rb.velocity.magnitude * 3.6f;

            bool hasFuel = fuelManager == null || fuelManager.HasFuel();
            bool drivable = damageSystem == null || !damageSystem.IsDestroyed();
            engineRunning = hasFuel && drivable;

            ApplySteering();
            ApplyMotorAndBrakes();
            ApplyAntiRoll(frontLeftWheel, frontRightWheel);
            ApplyAntiRoll(rearLeftWheel, rearRightWheel);
            UpdateWheelMeshes();
            UpdateEngineRPM();
            UpdateLightsAndIndicators();

            if (fuelManager != null && engineRunning)
            {
                float load = Mathf.Abs(throttleInput) + (currentSpeedKmh / Mathf.Max(1f, topSpeedKmh)) * 0.4f;
                fuelManager.ConsumeFuel(load * Time.fixedDeltaTime);
            }
        }

        private void ApplySteering()
        {
            float speedFactor = Mathf.Lerp(1f, 0.45f, currentSpeedKmh / Mathf.Max(10f, topSpeedKmh));
            float steerAngle = steerInput * maxSteerAngle * speedFactor;

            if (frontLeftWheel) frontLeftWheel.steerAngle = steerAngle;
            if (frontRightWheel) frontRightWheel.steerAngle = steerAngle;

            if (steeringWheelTransform)
            {
                steeringWheelTransform.localRotation = Quaternion.Euler(0f, 0f, -steerInput * 140f);
            }
        }

        private void ApplyMotorAndBrakes()
        {
            float torque = 0f;
            float brake = 0f;

            if (!engineRunning || currentGear == 0)
            {
                torque = 0f;
            }
            else if (currentSpeedKmh < topSpeedKmh)
            {
                float ratio = currentGear == -1 ? 2.8f : gearRatios[Mathf.Clamp(currentGear - 1, 0, gearRatios.Length - 1)];
                float direction = currentGear == -1 ? -1f : 1f;
                torque = Mathf.Max(0f, throttleInput) * direction * maxMotorTorque * (ratio / 1.8f) * mudDragMultiplier;

                if (throttleInput < -0.05f)
                {
                    if (currentSpeedKmh > 2.5f && currentGear > 0)
                    {
                        brake = Mathf.Abs(throttleInput) * maxBrakeTorque;
                        torque = 0f;
                    }
                    else
                    {
                        torque = throttleInput * maxMotorTorque * 0.75f * mudDragMultiplier;
                    }
                }
            }

            if (handbrakeActive)
            {
                brake = maxBrakeTorque * 1.4f;
                torque = 0f;
            }

            if (allWheelDrive)
            {
                if (frontLeftWheel) frontLeftWheel.motorTorque = torque * 0.45f;
                if (frontRightWheel) frontRightWheel.motorTorque = torque * 0.45f;
            }

            if (rearLeftWheel) rearLeftWheel.motorTorque = torque * (allWheelDrive ? 0.55f : 1f);
            if (rearRightWheel) rearRightWheel.motorTorque = torque * (allWheelDrive ? 0.55f : 1f);

            if (frontLeftWheel) frontLeftWheel.brakeTorque = brake * 0.6f;
            if (frontRightWheel) frontRightWheel.brakeTorque = brake * 0.6f;
            if (rearLeftWheel) rearLeftWheel.brakeTorque = brake;
            if (rearRightWheel) rearRightWheel.brakeTorque = brake;
        }

        private void ApplyAntiRoll(WheelCollider left, WheelCollider right)
        {
            if (!left || !right) return;
            WheelHit hit;
            float travelL = 1f;
            float travelR = 1f;

            if (left.GetGroundHit(out hit))
                travelL = (-left.transform.InverseTransformPoint(hit.point).y - left.radius) / left.suspensionDistance;
            if (right.GetGroundHit(out hit))
                travelR = (-right.transform.InverseTransformPoint(hit.point).y - right.radius) / right.suspensionDistance;

            float antiRoll = (travelL - travelR) * antiRollForce;
            if (left.isGrounded) rb.AddForceAtPosition(left.transform.up * -antiRoll, left.transform.position);
            if (right.isGrounded) rb.AddForceAtPosition(right.transform.up * antiRoll, right.transform.position);
        }

        private void UpdateWheelMeshes()
        {
            SyncWheel(frontLeftWheel, frontLeftMesh);
            SyncWheel(frontRightWheel, frontRightMesh);
            SyncWheel(rearLeftWheel, rearLeftMesh);
            SyncWheel(rearRightWheel, rearRightMesh);
        }

        private void SyncWheel(WheelCollider col, Transform mesh)
        {
            if (!col || !mesh) return;
            col.GetWorldPose(out Vector3 pos, out Quaternion rot);
            mesh.position = pos;
            mesh.rotation = rot;
        }

        private void UpdateEngineRPM()
        {
            float targetRPM = engineRunning ? 850f + Mathf.Abs(throttleInput) * 1850f + (currentSpeedKmh / Mathf.Max(1f, topSpeedKmh)) * 900f : 0f;
            engineRPM = Mathf.Lerp(engineRPM, Mathf.Clamp(targetRPM, 0f, 3600f), Time.fixedDeltaTime * 6f);
        }

        private void UpdateLightsAndIndicators()
        {
            indicatorTimer += Time.fixedDeltaTime;
            bool blink = Mathf.FloorToInt(indicatorTimer * 2.5f) % 2 == 0;
            if (leftIndicatorObj) leftIndicatorObj.SetActive(leftIndicatorOn && blink);
            if (rightIndicatorObj) rightIndicatorObj.SetActive(rightIndicatorOn && blink);

            if (brakeLights != null)
            {
                bool braking = throttleInput < -0.1f || handbrakeActive;
                foreach (var b in brakeLights)
                {
                    if (b != null) b.enabled = braking;
                }
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Vehicles/TractorController.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Vehicles
{
    public enum TractorAttachmentType
    {
        None,
        Trolley,
        Plough,
        Rotavator,
        Seeder,
        WaterTanker
    }

    [RequireComponent(typeof(VehicleController))]
    public class TractorController : MonoBehaviour
    {
        [Header("Tractor PTO & Hydraulics")]
        public TractorAttachmentType activeAttachment = TractorAttachmentType.None;
        public Transform hitchPoint;
        public Transform frontTowPoint;
        public GameObject trolleyPrefab;
        public GameObject ploughPrefab;
        public GameObject rotavatorPrefab;
        public GameObject seederPrefab;
        public GameObject waterTankerPrefab;

        [Header("Implement State")]
        public bool implementLowered = false;
        public bool ptoEngaged = false;
        public float tractionControlMultiplier = 1.25f;
        public ParticleSystem mudSplashParticles;
        public ParticleSystem exhaustSmokeParticles;

        [Header("Trolley Cargo")]
        public float cargoCapacityKg = 4500f;
        public float currentCargoKg = 0f;
        public string currentCargoCrop = "None";

        private VehicleController vehicle;
        private GameObject spawnedAttachment;

        private void Awake()
        {
            vehicle = GetComponent<VehicleController>();
        }

        private void Start()
        {
            EquipAttachment(activeAttachment);
        }

        public void EquipAttachment(TractorAttachmentType type)
        {
            if (spawnedAttachment != null)
            {
                Destroy(spawnedAttachment);
            }

            activeAttachment = type;
            GameObject prefab = type switch
            {
                TractorAttachmentType.Trolley => trolleyPrefab,
                TractorAttachmentType.Plough => ploughPrefab,
                TractorAttachmentType.Rotavator => rotavatorPrefab,
                TractorAttachmentType.Seeder => seederPrefab,
                TractorAttachmentType.WaterTanker => waterTankerPrefab,
                _ => null
            };

            if (prefab != null && hitchPoint != null)
            {
                spawnedAttachment = Instantiate(prefab, hitchPoint.position, hitchPoint.rotation, hitchPoint);
            }
        }

        public void ToggleImplement()
        {
            implementLowered = !implementLowered;
            ptoEngaged = implementLowered && (activeAttachment == TractorAttachmentType.Rotavator || activeAttachment == TractorAttachmentType.Seeder);
            if (spawnedAttachment != null)
            {
                float yOffset = implementLowered ? -0.22f : 0.12f;
                spawnedAttachment.transform.localPosition = new Vector3(0f, yOffset, 0f);
            }
        }

        public bool LoadCargo(string cropName, float amountKg)
        {
            if (activeAttachment != TractorAttachmentType.Trolley) return false;
            if (currentCargoKg + amountKg > cargoCapacityKg) return false;
            currentCargoCrop = cropName;
            currentCargoKg += amountKg;
            return true;
        }

        public float UnloadAllCargo()
        {
            float unloaded = currentCargoKg;
            currentCargoKg = 0f;
            currentCargoCrop = "None";
            return unloaded;
        }

        private void Update()
        {
            if (exhaustSmokeParticles != null)
            {
                var emission = exhaustSmokeParticles.emission;
                emission.rateOverTime = Mathf.Lerp(4f, 28f, vehicle.engineRPM / 3600f);
            }
        }

        private void OnTriggerStay(Collider other)
        {
            if (other.CompareTag("MudZone"))
            {
                vehicle.SetMudResistance(0.55f * tractionControlMultiplier);
                if (mudSplashParticles != null && vehicle.currentSpeedKmh > 3f && !mudSplashParticles.isPlaying)
                {
                    mudSplashParticles.Play();
                }
            }
        }

        private void OnTriggerExit(Collider other)
        {
            if (other.CompareTag("MudZone"))
            {
                vehicle.SetMudResistance(1f);
                if (mudSplashParticles != null) mudSplashParticles.Stop();
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Vehicles/VehicleCamera.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Vehicles
{
    public enum CameraViewMode
    {
        ThirdPerson,
        InteriorCockpit,
        HoodView,
        OrbitCinematic
    }

    public class VehicleCamera : MonoBehaviour
    {
        public Transform targetVehicle;
        public Transform interiorCameraMount;
        public Transform hoodCameraMount;
        public CameraViewMode viewMode = CameraViewMode.ThirdPerson;

        [Header("Third Person Follow")]
        public Vector3 chaseOffset = new Vector3(0f, 3.4f, -7.8f);
        public float followDamping = 6.5f;
        public float lookDamping = 8.0f;

        private float orbitYaw = 0f;

        public void SwitchCameraMode()
        {
            int next = ((int)viewMode + 1) % 4;
            viewMode = (CameraViewMode)next;
        }

        public void SetTarget(Transform vehicleRoot, Transform interior, Transform hood)
        {
            targetVehicle = vehicleRoot;
            interiorCameraMount = interior;
            hoodCameraMount = hood;
        }

        private void LateUpdate()
        {
            if (!targetVehicle) return;

            switch (viewMode)
            {
                case CameraViewMode.ThirdPerson:
                    Vector3 desiredPos = targetVehicle.TransformPoint(chaseOffset);
                    transform.position = Vector3.Lerp(transform.position, desiredPos, Time.deltaTime * followDamping);
                    Vector3 lookTarget = targetVehicle.position + Vector3.up * 1.4f;
                    Quaternion targetRot = Quaternion.LookRotation(lookTarget - transform.position);
                    transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, Time.deltaTime * lookDamping);
                    break;

                case CameraViewMode.InteriorCockpit:
                    if (interiorCameraMount != null)
                    {
                        transform.position = interiorCameraMount.position;
                        transform.rotation = interiorCameraMount.rotation;
                    }
                    break;

                case CameraViewMode.HoodView:
                    if (hoodCameraMount != null)
                    {
                        transform.position = hoodCameraMount.position;
                        transform.rotation = hoodCameraMount.rotation;
                    }
                    break;

                case CameraViewMode.OrbitCinematic:
                    orbitYaw += Time.deltaTime * 22f;
                    Quaternion orbitRot = Quaternion.Euler(18f, orbitYaw, 0f);
                    transform.position = targetVehicle.position + orbitRot * new Vector3(0f, 2.2f, -8.5f);
                    transform.LookAt(targetVehicle.position + Vector3.up * 1.1f);
                    break;
            }
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Vehicles/VehicleEnterExit.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Vehicles
{
    public class VehicleEnterExit : MonoBehaviour
    {
        public GameObject playerCharacter;
        public VehicleController activeVehicle;
        public VehicleCamera vehicleCamera;
        public float interactionRadius = 4.2f;
        public bool isDriving { get; private set; }

        public void TryToggleEnterExit()
        {
            if (isDriving)
            {
                ExitVehicle();
            }
            else
            {
                FindAndEnterNearestVehicle();
            }
        }

        private void FindAndEnterNearestVehicle()
        {
            Collider[] hits = Physics.OverlapSphere(playerCharacter.transform.position, interactionRadius);
            VehicleController closest = null;
            float bestDist = float.MaxValue;

            foreach (var hit in hits)
            {
                var vc = hit.GetComponentInParent<VehicleController>();
                if (vc != null)
                {
                    float d = Vector3.Distance(playerCharacter.transform.position, vc.transform.position);
                    if (d < bestDist)
                    {
                        bestDist = d;
                        closest = vc;
                    }
                }
            }

            if (closest != null)
            {
                EnterVehicle(closest);
            }
        }

        public void EnterVehicle(VehicleController vehicle)
        {
            activeVehicle = vehicle;
            isDriving = true;
            if (playerCharacter) playerCharacter.SetActive(false);
            if (vehicleCamera)
            {
                vehicleCamera.SetTarget(vehicle.transform, vehicle.driverSeatPoint, vehicle.transform);
            }
        }

        public void ExitVehicle()
        {
            if (!activeVehicle) return;
            Vector3 exitPos = activeVehicle.exitPoint != null
                ? activeVehicle.exitPoint.position
                : activeVehicle.transform.position + activeVehicle.transform.right * -2.4f;

            if (playerCharacter)
            {
                playerCharacter.transform.position = exitPos;
                playerCharacter.SetActive(true);
            }

            activeVehicle.SetInputs(0f, 0f, true);
            activeVehicle = null;
            isDriving = false;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Vehicles/FuelManager.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Vehicles
{
    public class FuelManager : MonoBehaviour
    {
        public float maxFuelLiters = 65f;
        public float currentFuelLiters = 65f;
        public float consumptionRatePerSec = 0.045f;
        public float lowFuelThreshold = 0.15f;

        public float NormalizedFuel => currentFuelLiters / Mathf.Max(1f, maxFuelLiters);

        public bool HasFuel() => currentFuelLiters > 0.01f;

        public bool IsLowFuel() => NormalizedFuel <= lowFuelThreshold;

        public void ConsumeFuel(float loadFactor)
        {
            currentFuelLiters = Mathf.Max(0f, currentFuelLiters - loadFactor * consumptionRatePerSec);
        }

        public float RefuelFull(float pricePerLiter, ref int playerMoney)
        {
            float needed = maxFuelLiters - currentFuelLiters;
            int cost = Mathf.CeilToInt(needed * pricePerLiter);
            if (playerMoney >= cost)
            {
                playerMoney -= cost;
                currentFuelLiters = maxFuelLiters;
                return needed;
            }
            return 0f;
        }
    }
}
`,
  },
  {
    path: 'Assets/Scripts/Vehicles/VehicleDamageSystem.cs',
    category: 'Script',
    content: `using UnityEngine;

namespace BharatTractorLife.Vehicles
{
    public class VehicleDamageSystem : MonoBehaviour
    {
        public float maxHealth = 100f;
        public float currentHealth = 100f;
        public float collisionThreshold = 6.5f;
        public ParticleSystem damageSmoke;

        public bool IsDestroyed() => currentHealth <= 0f;

        public void RepairFull()
        {
            currentHealth = maxHealth;
            if (damageSmoke && damageSmoke.isPlaying) damageSmoke.Stop();
        }

        private void OnCollisionEnter(Collision collision)
        {
            float impact = collision.relativeVelocity.magnitude;
            if (impact > collisionThreshold)
            {
                float dmg = (impact - collisionThreshold) * 2.4f;
                ApplyDamage(dmg);
            }
        }

        public void ApplyDamage(float amount)
        {
            currentHealth = Mathf.Max(0f, currentHealth - amount);
            if (currentHealth < 35f && damageSmoke != null && !damageSmoke.isPlaying)
            {
                damageSmoke.Play();
            }
        }
    }
}
`,
  },
];
