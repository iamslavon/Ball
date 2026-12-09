using Ball.Application.Tracks;
using Ball.Application.Tracks.Admin;
using Ball.Domain.Tracks;

namespace Ball.Application.Tests.Tracks;

/// <summary>Test double for both track ports: keeps tracks in a list, in insertion order, with ids assigned from 1 when saved.</summary>
internal sealed class InMemoryTrackRepository : ITrackRepository, ITrackStore
{
    private readonly List<Track> _tracks = [];
    private readonly List<Track> _pending = [];

    public int SaveCount { get; private set; }

    public IReadOnlyList<Track> Saved => _tracks;

    /// <summary>Stores a track right away (test setup) and returns its id.</summary>
    public int Seed(Track track)
    {
        _tracks.Add(track);
        AssignId(track, _tracks.Count);
        return track.Id;
    }

    // ITrackRepository: what players see — published tracks, in their published version
    public Task<IReadOnlyList<TrackSummary>> ListSummariesAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<TrackSummary>>(_tracks
            .Where(t => t.IsPublished)
            .Select(t => new TrackSummary(t.Id, t.Name, t.PublishedAt!.Value))
            .ToList());

    public Task<TrackDetails?> FindDetailsAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(_tracks
            .Where(t => t.Id == id && t.IsPublished)
            .Select(t => (TrackDetails?)new TrackDetails(t.Id, t.Name, t.PublishedDefinition!, t.CreatedAt, t.PublishedAt!.Value))
            .FirstOrDefault());

    public Task<bool> IsPublishedAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(_tracks.Any(t => t.Id == id && t.IsPublished));

    // ITrackStore
    public Task<IReadOnlyList<AdminTrackSummary>> ListAllSummariesAsync(CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<AdminTrackSummary>>(_tracks
            .Select(t => new AdminTrackSummary(t.Id, t.Name, t.UpdatedAt, t.IsPublished))
            .ToList());

    public Task<Track?> FindAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(_tracks.FirstOrDefault(t => t.Id == id));

    public Task<bool> NameTakenAsync(string name, int? exceptId, CancellationToken cancellationToken) =>
        Task.FromResult(_tracks.Concat(_pending).Any(t => t.Name == name && t.Id != exceptId));

    public void Add(Track track) => _pending.Add(track);

    public Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        foreach (var track in _pending) Seed(track);
        _pending.Clear();
        SaveCount++;
        return Task.CompletedTask;
    }

    private static void AssignId(Track track, int id) =>
        typeof(Track).GetProperty(nameof(Track.Id))!.SetValue(track, id);
}
